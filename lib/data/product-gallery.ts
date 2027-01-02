import { getMobileGallerySource } from "./mobile-gallery.ts";
import { PRODUCTS, type ProductVariant } from "./products.ts";

export type GalleryPhoto = {
  src: string;
  mobileSrc: string;
  mobileOptimized: boolean;
  unoptimized?: boolean;
  label: string;
  light?: "on" | "off";
  switchTo?: number;
  portraitLead: boolean;
};

// Preserve the storefront order. Some finishes lead with a styled shoot and
// put the two matching studio views further along the strip.
const styledLeads = new Set(["3-white", "1-matcha", "2-tangerine"]);
const studioPairs = new Map(
  PRODUCTS.flatMap((product) =>
    product.variants.map((variant) => {
      const start = styledLeads.has(variant.id) ? 4 : 0;
      return [variant.id, variant.images.slice(start, start + 2)] as const;
    })
  )
);

export function getProductGallery(variant: ProductVariant): GalleryPhoto[] {
  const { images } = variant;
  const pair = studioPairs.get(variant.id);
  const [off, on] =
    pair?.map((original) =>
      images.findIndex(
        (image) => image.src === original.src && image.mobileSrc === original.mobileSrc
      )
    ) ?? [];
  const canSwitch = off >= 0 && on >= 0;
  return images.map((image, index) => {
    const source = image.mobileSrc ?? image.src;
    const mobileSrc = getMobileGallerySource(source);
    const light = canSwitch && index === off ? "off" : canSwitch && index === on ? "on" : undefined;
    return {
      src: image.src,
      mobileSrc,
      mobileOptimized: mobileSrc !== source || !!image.unoptimized,
      unoptimized: image.unoptimized,
      label: light ? "Studio view with light " + light : "View " + (index + 1),
      light,
      switchTo: light === "off" ? on : light === "on" ? off : undefined,
      portraitLead: index === 0 && styledLeads.has(variant.id) && canSwitch && !light,
    };
  });
}
