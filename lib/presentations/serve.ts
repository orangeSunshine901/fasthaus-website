import { createHash } from "node:crypto";
import {
  resolvePresentationAsset,
  TWIST_LOCK_PRESENTATION,
  type PresentationAsset,
} from "./twist-lock-lid.ts";

type AssetAccess = {
  isEditor: () => Promise<boolean>;
  download: (path: string) => Promise<Blob>;
};

const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Vercel-CDN-Cache-Control": "no-store",
  Vary: "Cookie",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "frame-ancestors 'self'; base-uri 'none'; object-src 'none'",
};

function unavailable(message: string, status: number) {
  return new Response(message, {
    status,
    headers: { ...privateHeaders, "Content-Type": "text/plain; charset=utf-8" },
  });
}

/** Every request is authorized, including images excluded by the global proxy matcher. */
export async function servePresentationAsset(
  segments: readonly string[],
  access: AssetAccess,
  presentation: {
    storagePrefix: string;
    assets: readonly PresentationAsset[];
  } = TWIST_LOCK_PRESENTATION
) {
  try {
    if (!(await access.isEditor())) return unavailable("Please sign in to Fasthaus admin.", 401);
  } catch {
    return unavailable("Admin access could not be verified. Please try again.", 503);
  }

  const asset = resolvePresentationAsset(segments, presentation.assets);
  if (!asset) return unavailable("Presentation file not found.", 404);

  try {
    const blob = await access.download(`${presentation.storagePrefix}/${asset.path}`);
    if (blob.size !== asset.bytes) throw new Error("Unexpected presentation file size");
    const bytes = await blob.arrayBuffer();
    if (createHash("sha256").update(new Uint8Array(bytes)).digest("hex") !== asset.sha256) {
      throw new Error("Unexpected presentation file content");
    }
    return new Response(bytes, {
      headers: { ...privateHeaders, "Content-Type": asset.contentType },
    });
  } catch {
    // Do not return storage URLs, keys or upstream errors to the browser.
    return unavailable(
      "The presentation files are temporarily unavailable. Please try again.",
      503
    );
  }
}
