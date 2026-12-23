import { MOBILE_GALLERY_IMAGES } from "./mobile-gallery-images.ts";
import type { ProductVariant } from "./products.ts";

// Match the product-gallery camera angle in both states. The older homepage
// cut-outs have transparent backgrounds and are framed differently from the grid.
export function collectionPhoto(variant: ProductVariant, lit: boolean): string {
  const original = lit ? variant.featuredImages.lightOn : variant.collectionImage;
  if (!original.startsWith("/") || variant.featuredImages.lightOff === variant.collectionImage) {
    return original;
  }
  const suffix = lit ? "-on-product-mobile.png" : "-off-product-mobile.png";
  const source =
    variant.images.find((photo) => photo.mobileSrc?.endsWith(suffix))?.mobileSrc ?? original;
  return MOBILE_GALLERY_IMAGES[source] ?? source;
}
