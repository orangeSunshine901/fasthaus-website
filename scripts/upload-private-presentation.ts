import { createHash, randomUUID } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";
import {
  PRIVATE_PRESENTATIONS_BUCKET,
  TWIST_LOCK_PRESENTATION,
} from "../lib/presentations/twist-lock-lid.ts";

// Source files must stay outside this public repository. The entire local bundle
// is checked before connecting to Storage; this command never makes a bucket public.
async function main() {
  const { values } = parseArgs({
    options: { from: { type: "string" }, "dry-run": { type: "boolean", default: false } },
  });
  if (!values.from) throw new Error("Provide --from /absolute/path/to/Website/dist");
  const source = await realpath(values.from);
  const files = [];
  for (const asset of TWIST_LOCK_PRESENTATION.assets) {
    const file = path.join(source, asset.path);
    const info = await lstat(file);
    if (!info.isFile() || info.isSymbolicLink())
      throw new Error(`Invalid source file: ${asset.path}`);
    const actualPath = await realpath(file);
    if (!actualPath.startsWith(source + path.sep))
      throw new Error(`Source escapes bundle: ${asset.path}`);
    const data = await readFile(file);
    if (
      data.length !== asset.bytes ||
      createHash("sha256").update(data).digest("hex") !== asset.sha256
    ) {
      throw new Error(`Source differs from the reviewed presentation: ${asset.path}`);
    }
    files.push({ asset, data });
  }
  console.log(
    `Verified ${files.length} files for the original / Design Version ${TWIST_LOCK_PRESENTATION.designVersion} comparison.`
  );
  if (values["dry-run"]) {
    console.log("Dry run complete. No network requests or uploads were made.");
    return;
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !secret || !publicKey)
    throw new Error("Load the existing Fasthaus Supabase environment before uploading.");
  const options = {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  };
  const client = createClient(url, secret, options);
  const { data: bucket, error: bucketError } = await client.storage.getBucket(
    PRIVATE_PRESENTATIONS_BUCKET
  );
  if (bucketError || !bucket)
    throw new Error("Apply the private-presentations migration before uploading.");
  if (bucket.public !== false)
    throw new Error("Upload refused: the presentations bucket is not private.");
  const storage = client.storage.from(PRIVATE_PRESENTATIONS_BUCKET);
  const anonymous = createClient(url, publicKey, options).storage.from(
    PRIVATE_PRESENTATIONS_BUCKET
  );
  async function verifyAnonymousDenial(key: string) {
    const result = await anonymous.download(key);
    const status = Number(
      result.error && "status" in result.error ? result.error.status : NaN
    );
    if (result.data || !result.error || ![400, 401, 403, 404].includes(status)) {
      throw new Error(
        "Could not confirm that anonymous Storage reads are blocked. Check the private policy before uploading."
      );
    }
  }

  // Test an innocuous file before any confidential content is uploaded. This
  // catches an existing private bucket with an unexpectedly broad read policy.
  const canary = `${TWIST_LOCK_PRESENTATION.storagePrefix}/__access-check-${randomUUID()}.txt`;
  const check = await storage.upload(canary, "Fasthaus private access check", {
    contentType: "text/plain",
    cacheControl: "0",
    upsert: false,
  });
  if (check.error) throw new Error("Could not run the private Storage access check.");
  try {
    await verifyAnonymousDenial(canary);
  } finally {
    const cleanup = await storage.remove([canary]);
    if (cleanup.error)
      throw new Error(
        "Could not remove the temporary access-check file. No presentation files were uploaded."
      );
  }

  for (const { asset, data } of files) {
    const destination = `${TWIST_LOCK_PRESENTATION.storagePrefix}/${asset.path}`;
    const { error } = await storage.upload(destination, data, {
      contentType: asset.contentType.split(";")[0],
      cacheControl: "0",
      upsert: false,
    });
    // A repeated run may encounter an existing object. Verify its exact bytes
    // instead of overwriting it or assuming the earlier upload succeeded.
    const verified = await storage.download(destination);
    if (
      verified.error ||
      !verified.data ||
      createHash("sha256")
        .update(new Uint8Array(await verified.data.arrayBuffer()))
        .digest("hex") !== asset.sha256
    ) {
      throw new Error(
        `Could not save and verify ${asset.path}${error ? "; check Storage access" : ""}.`
      );
    }
    console.log(`Saved and verified ${asset.path}`);
  }

  for (const name of [
    "index.html", "comparison.js", "assets/clean3.glb", "assets/k3-camera-tour.json",
    "assets/original.glb", "assets/original-camera-tour.glb", "assets/comparison-map.json",
  ]) {
    await verifyAnonymousDenial(`${TWIST_LOCK_PRESENTATION.storagePrefix}/${name}`);
  }
  console.log(
    "Upload complete. Anonymous Storage reads were rejected. Verify admin sign-in and sign-out on the deployed route before connecting the subdomain."
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Private presentation upload failed.");
  process.exitCode = 1;
});
