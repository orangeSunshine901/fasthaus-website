import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { servePresentationAsset } from "../lib/presentations/serve.ts";
import {
  resolvePresentationAsset,
  TWIST_LOCK_PRESENTATION,
} from "../lib/presentations/twist-lock-lid.ts";

const content = "A non-confidential test fixture.";
const fixture = {
  storagePrefix: "fixture/v1",
  assets: [
    {
      path: "assets/model.glb",
      contentType: "model/gltf-binary",
      bytes: Buffer.byteLength(content),
      sha256: createHash("sha256").update(content).digest("hex"),
    },
  ],
};

function assertPrivate(response: Response) {
  assert.match(response.headers.get("Cache-Control") ?? "", /private, no-store/);
  assert.equal(response.headers.get("CDN-Cache-Control"), "no-store");
  assert.equal(response.headers.get("Vercel-CDN-Cache-Control"), "no-store");
  assert.equal(response.headers.get("Vary"), "Cookie");
  assert.equal(response.headers.get("Cross-Origin-Resource-Policy"), "same-origin");
  assert.equal(response.headers.get("X-Content-Type-Options"), "nosniff");
}

test("anonymous requests cannot read or discover presentation assets", async () => {
  for (const asset of [
    ["index.html"],
    ["assets", "clean3.glb"],
    ["assets", "tour", "twist.webp"],
    ["does-not-exist"],
  ]) {
    const response = await servePresentationAsset(asset, {
      isEditor: async () => false,
      download: async () => {
        throw new Error("Storage must not be reached");
      },
    });
    assert.equal(response.status, 401);
    assertPrivate(response);
    assert.equal(await response.text(), "Please sign in to Fasthaus admin.");
  }
});

test("storage is never reached for unknown files or path traversal", async () => {
  for (const asset of [
    [],
    ["..", "index.html"],
    ["%2e%2e", "index.html"],
    ["assets/clean3.glb"],
    ["assets\\clean3.glb"],
    [".env"],
    ["assets", "unknown.glb"],
  ]) {
    assert.equal(resolvePresentationAsset(asset), null);
    const response = await servePresentationAsset(asset, {
      isEditor: async () => true,
      download: async () => {
        throw new Error("Storage must not be reached");
      },
    });
    assert.equal(response.status, 404);
    assertPrivate(response);
  }
});

test("a verified file is served privately and the next request is denied after sign-out", async () => {
  let signedIn = true;
  let downloads = 0;
  const access = {
    isEditor: async () => signedIn,
    download: async (key: string) => {
      downloads++;
      assert.equal(key, "fixture/v1/assets/model.glb");
      return new Blob([content]);
    },
  };
  const response = await servePresentationAsset(["assets", "model.glb"], access, fixture);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Content-Type"), "model/gltf-binary");
  assert.equal(await response.text(), content);
  assertPrivate(response);
  signedIn = false;
  const denied = await servePresentationAsset(["assets", "model.glb"], access, fixture);
  assert.equal(denied.status, 401);
  assertPrivate(denied);
  assert.equal(downloads, 1);
});

test("failed authorization, unavailable storage and altered payloads fail closed", async () => {
  const cases = [
    {
      isEditor: async () => {
        throw new Error("private auth detail");
      },
      download: async () => new Blob([content]),
    },
    {
      isEditor: async () => true,
      download: async () => {
        throw new Error("private upstream URL and key");
      },
    },
    { isEditor: async () => true, download: async () => new Blob(["wrong size"]) },
    { isEditor: async () => true, download: async () => new Blob(["X" + content.slice(1)]) },
  ];
  for (const access of cases) {
    const response = await servePresentationAsset(["assets", "model.glb"], access, fixture);
    assert.equal(response.status, 503);
    assertPrivate(response);
    assert.doesNotMatch(
      await response.text(),
      /private auth detail|upstream URL|key|non-confidential/
    );
  }
});

test("the reviewed bundle covers entry point, modules, model data and fallback views", () => {
  for (const path of [
    "index.html",
    "app.js",
    "presentation.js",
    "assets/clean3.glb",
    "assets/k3-camera-tour.json",
    "assets/tour/twist.webp",
    "vendor/three/build/three.module.js",
  ]) {
    assert.ok(resolvePresentationAsset(path.split("/")));
  }
  assert.equal(
    new Set(TWIST_LOCK_PRESENTATION.assets.map((asset) => asset.path)).size,
    TWIST_LOCK_PRESENTATION.assets.length
  );
});
