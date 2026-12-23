import ShopLayout from "@/components/layout/ShopLayout";
import CollectionExperience from "@/components/collection/CollectionExperience";
import { getMediaProducts } from "@/lib/cms/products";
import { getCollectionProducts } from "@/lib/data/products";
import CollectionFeatures from "@/components/collection/CollectionFeatures";
import CollectionViewed from "@/components/analytics/CollectionViewed";
import Breadcrumbs from "@/components/seo/Breadcrumbs";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  title: "Shop the Lamp Collection",
  description:
    "Browse the full Fasthaus collection of sculptural lamps, each made to order in the UAE from plant-based material and available in several colours.",
  path: "/collection",
});

export default async function CollectionsPage() {
  const products = getCollectionProducts(await getMediaProducts());
  return (
    <ShopLayout>
      <CollectionViewed collection="all" productCount={products.length} />
      <CollectionExperience
        products={products}
        title="Table lamps"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { name: "Home", path: "/" },
              { name: "Collection", path: "/collection" },
            ]}
          />
        }
      />
      <CollectionFeatures />
    </ShopLayout>
  );
}
