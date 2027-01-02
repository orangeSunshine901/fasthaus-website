import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";
import { selections, galleryPath } from "../lib/data/gallery-crops.ts";

// Compose the source once, so the browser doesn't stretch a wide banner to fill
// an almost-square frame. Keep identical bounds for both studio exposures.
await mkdir("public/product-views", { recursive: true });
const clamp = (value, max) => Math.max(0, Math.min(max, Math.round(value)));
for (const [id, views] of Object.entries(selections)) {
  for (const [index, [path, , x = 0.5, y, requestedHeight]] of views.entries()) {
    const source = "public" + path;
    const { width, height } = (await sharp(source).metadata()).autoOrient;
    const studio = index < 2;
    const round = id.startsWith("4-");
    const smoke = id === "1-smoke-grey";
    const defaultHeight = smoke ? 1216 : round ? 1392 : 1344;
    const defaultY = !studio || smoke ? 0.5 : round ? 0.517 : 0.52;
    const h = Math.floor(Math.min(width * 8 / 9, height, requestedHeight ?? (studio ? defaultHeight : height)));
    const w = Math.round(h * 9 / 8);
    const region = {
      width: w,
      height: h,
      left: clamp(width * x - w / 2, width - w),
      top: clamp(height * (y ?? defaultY) - h / 2, height - h),
    };
    let encoded;
    for (const quality of [88, 84, 81, 78, 74]) {
      encoded = await sharp(source).autoOrient().extract(region)
        .resize({width: quality < 80 ? 1260 : 1404, withoutEnlargement: true})
        .webp({quality, smartSubsample: true}).toBuffer();
      if (encoded.length <= 300 * 1024) break;
    }
    await writeFile("public" + galleryPath(id, index), encoded);
  }
}
