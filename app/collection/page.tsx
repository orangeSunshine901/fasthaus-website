import ShopLayout from "@/components/layout/ShopLayout";
import CollectionExperience from "@/components/collection/CollectionExperience";
import { getMediaProducts } from "@/lib/cms/products";
import { getCollectionProducts } from "@/lib/data/products";
import type { CollectionHeroSlide } from "@/components/collection/CollectionHero";
import CollectionViewed from "@/components/analytics/CollectionViewed";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Shop the Lamp Collection",
  description:
    "Browse the full Fasthaus collection of sculptural lamps, each made to order in the UAE from plant-based material and available in several colours.",
  path: "/collection",
});

const COLLECTION_HERO_SLIDES = [
  {
    id: "nasaq-blue",
    lampName: "NASAQ",
    colorName: "COBALT BLUE",
    href: "/product/nasaq-lamp?variant=3-cobalt-blue",
    image: "/stack-lamp/stack-lamp-blue-off-shadow.png",
    background: {
      desktop: "/collection-hero/nasaq-blue-desktop.webp",
      mobile: "/collection-hero/nasaq-blue-mobile.webp",
    },
    colors: ["#101522", "#155EEF", "#C8DBFF", "#F7F9FF"],
  },
  {
    id: "pearl-red",
    lampName: "HAMRAH",
    colorName: "CHERRY RED",
    href: "/product/hamrah-lamp?variant=4-cherry-red",
    image: "/pearl-lamp/pearl-lamp-red-off-shadow.png",
    background: {
      desktop: "/collection-hero/pearl-red-desktop.webp",
      mobile: "/collection-hero/pearl-red-mobile.webp",
    },
    colors: ["#171013", "#7c1d21", "#FFD1CC", "#FFF7F4"],
  },
  {
    id: "mushroom-orange",
    lampName: "KASANE",
    colorName: "TANGERINE",
    href: "/product/kasane-lamp?variant=2-tangerine",
    image: "/mushroom-lamp/mushroom-orange-off.png",
    background: {
      desktop: "/collection-hero/mushroom-orange-desktop.webp",
      mobile: "/collection-hero/mushroom-orange-mobile.webp",
    },
    colors: ["#141114", "#FF4B1F", "#FFDBD2", "#F8F6F3"],
  },
  {
    id: "flute-matcha",
    lampName: "NUJAJ",
    colorName: "MATCHA",
    href: "/product/nujaj-desk-lamp?variant=1-matcha",
    image: "/flute-lamp/flute-matcha-off-shadow.png",
    background: {
      desktop: "/collection-hero/flute-matcha-desktop.webp",
      mobile: "/collection-hero/flute-matcha-mobile.webp",
    },
    colors: ["#101711", "#cfd5ad", "#e2efb8", "#F7F7ED"],
  },
] as const satisfies readonly CollectionHeroSlide[];

export default async function CollectionsPage() {
  const products = getCollectionProducts(await getMediaProducts());
  const slides = COLLECTION_HERO_SLIDES.map((slide) => {
    const variantId = new URL(slide.href, "https://fasthaus.ae").searchParams.get("variant");
    const variant = products.flatMap((product) => product.variants).find((item) => item.id === variantId);
    return { ...slide, image: variant?.collectionHeroImage ?? slide.image };
  }) as [CollectionHeroSlide, ...CollectionHeroSlide[]];
  return (
    <ShopLayout>
      <CollectionViewed collection="all" productCount={products.length} />
      <CollectionExperience
        products={products}
        slides={slides}
        breadcrumbs={
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Collection", path: "/collection" },
            ]}
          />
        }
      />
    </ShopLayout>
  );
}
