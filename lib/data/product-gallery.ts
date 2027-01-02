import { PRODUCTS, getVariantGalleryImages, type ProductVariant } from "./products.ts";
import { galleryPath, selections } from "./gallery-crops.ts";

export type GalleryPhoto = {
  src: string;
  label: string;
  light?: "off" | "on";
  mobileSrc?: string;
  unoptimized?: boolean;
};

const defaults = new Map(PRODUCTS.flatMap((product) =>
  product.variants.map((variant) => [variant.id, variant] as const)
));

export function getProductGallery(variant: ProductVariant): GalleryPhoto[] {
  const original = defaults.get(variant.id);
  const views = selections[variant.id];
  // Respect custom uploads, ordering and lead images from the media editor.
  if (views && original && original.mainImage === variant.mainImage &&
      original.images.length === variant.images.length &&
      variant.images.every(({src, mobileSrc}, i) =>
        src === original.images[i].src && mobileSrc === original.images[i].mobileSrc)) {
    return views.map(([, label], i) => ({
      src: galleryPath(variant.id, i),
      label,
      light: i === 0 ? "off" : i === 1 ? "on" : undefined,
      unoptimized: true,
    }));
  }
  return getVariantGalleryImages(variant).map((image, i) => ({
    ...image, label: "View " + (i + 1),
  }));
}
