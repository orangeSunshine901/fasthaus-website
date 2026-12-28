"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { getVariantImage, type Product, type ProductVariant } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart";
import DirhamPrice from "@/components/ui/DirhamPrice";
import ProductGallery from "@/components/product/pdp/ProductGallery";
import PurchaseRow from "@/components/product/pdp/PurchaseRow";
import ProductTabs, { type ProductTab } from "@/components/product/pdp/ProductTabs";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import { productItem, pushEcommerceEventWhenConsentReady } from "@/lib/analytics/ecommerce";
import { useMarketingConsent } from "@/lib/consent/use-marketing-consent";
import { trackMetaProduct } from "@/lib/analytics/meta-client";
import { useAnalyticsConsent } from "@/providers/AnalyticsConsentContext";

export default function PDPClient({
  product,
  initialVariantId,
}: {
  product: Product;
  initialVariantId: string;
}) {
  const consent = useAnalyticsConsent();
  const viewedProduct = useRef<string | null>(null);
  const searchParams = useSearchParams();
  const selectedVariant = product.variants.find(
    (variant) => variant.id === (searchParams.get("variant") ?? initialVariantId)
  ) ?? product.variants[0];
  const [activeImage, setActiveImage] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);
  const [galleryPassed, setGalleryPassed] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<ProductTab>("materials");

  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const closeDrawer = useCartStore((s) => s.closeDrawer);
  const cartError = useCartStore((s) => s.error);
  const adding = useCartStore((s) => s.pending.includes(selectedVariant.id));
  const router = useRouter();
  const drawerOpen = useCartStore((s) => s.drawerOpen);

  useEffect(() => {
    const gallery = galleryRef.current;
    if (!gallery) return;
    // Keep the mobile purchase bar clear of the photo and both gallery controls.
    const observer = new IntersectionObserver(([entry]) => {
      setGalleryPassed(entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(gallery);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // A direct visit can render before Silktide restores the visitor's choice.
    if (consent !== "granted" || viewedProduct.current === product.id) return;
    viewedProduct.current = product.id;
    capture(analyticsEvents.productViewed, {
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      collection: product.category,
      variant_id: selectedVariant.id,
      price: selectedVariant.price,
      currency: "AED",
      stock_status: selectedVariant.stock > 0 ? "in_stock" : "out_of_stock",
      made_to_order: true,
    });
  }, [consent, product, selectedVariant]);

  const marketing = useMarketingConsent();
  const lastMetaVariant = useRef<string | null>(null);
  useEffect(() => {
    if (marketing !== "granted") {
      lastMetaVariant.current = null;
      return;
    }
    if (lastMetaVariant.current === selectedVariant.id) return;
    lastMetaVariant.current = selectedVariant.id;
    trackMetaProduct(selectedVariant.sku, selectedVariant.price);
  }, [marketing, selectedVariant]);

  // GA4 view_item: once per page view and again whenever the shopper switches variant.
  useEffect(
    () =>
      pushEcommerceEventWhenConsentReady("view_item", [
        productItem({
          variantId: selectedVariant.id,
          productName: product.name,
          variantName: selectedVariant.color,
          price: selectedVariant.price,
          quantity: 1,
        }),
      ]),
    [product.name, selectedVariant]
  );

  async function addSelectedItem(quantity: number) {
    const added = await addItem({
      id: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantColor: selectedVariant.color,
      price: selectedVariant.price,
      quantity,
      image: getVariantImage(selectedVariant),
    });
    if (added)
      capture(analyticsEvents.productAddedToCart, {
        source: "product_detail",
        variant_id: selectedVariant.id,
        variant_color: selectedVariant.color,
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        price: selectedVariant.price,
        currency: "AED",
        quantity,
        cart_value: selectedVariant.price * quantity,
      });
    return added;
  }

  async function handleAddToCart() {
    const addingItem = addSelectedItem(quantity);
    openDrawer();
    await addingItem;
  }

  async function handleBuyNow() {
    const addingItem = addSelectedItem(quantity);
    closeDrawer();
    router.push("/checkout");
    await addingItem;
  }

  // Hero shortcut: one of the selected colour, then checkout, where the quantity can be
  // changed. A colour already in the cart is not added again, so its quantity stays put.
  async function handleQuickBuy() {
    const inCart = useCartStore.getState().items.some((item) => item.id === selectedVariant.id);
    const addingItem = inCart ? Promise.resolve(true) : addSelectedItem(1);
    closeDrawer();
    router.push("/checkout");
    return addingItem;
  }

  function handleVariantChange(variant: ProductVariant) {
    setActiveImage(0);
    setQuantity((current) => Math.min(current, variant.stock));
    const url = new URL(window.location.href);
    url.searchParams.set("variant", variant.id);
    // Let Next.js sync the URL with its router, including Back from checkout.
    window.history.replaceState(null, "", url);
    capture(analyticsEvents.productOptionSelected, {
      source: "product_detail",
      variant_id: variant.id,
      variant_color: variant.color,
      product_id: product.id,
      option_type: "color",
      option_value: variant.color,
      price: variant.price,
      currency: "AED",
    });
  }

  return (
    <div className="flex flex-col gap-8 lg:gap-12">
      <div ref={galleryRef}>
        <ProductGallery
          images={selectedVariant.images}
          name={product.name}
          description={product.designStory}
          variants={product.variants}
          selectedVariant={selectedVariant}
          activeIndex={activeImage}
          onVariantChange={handleVariantChange}
          onQuickBuy={handleQuickBuy}
          onSelect={(index) => {
            setActiveImage(index);
            capture(analyticsEvents.productImageViewed, {
              product_id: product.id,
              image_index: index,
            });
          }}
        />
      </div>
      <PurchaseRow
        product={product}
        selectedVariant={selectedVariant}
        quantity={quantity}
        onQuantityChange={setQuantity}
        addOnsTotal={0}
        busy={adding}
        error={cartError}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
      />
      <div className="scroll-mt-28">
        <ProductTabs product={product} activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
      {galleryPassed && !drawerOpen && (
        <div
          aria-label="Quick purchase"
          className="sticky bottom-0 z-40 -mx-5 flex items-center gap-4 border-t border-[var(--color-border)] bg-white px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-[var(--color-text-secondary)]">
              {selectedVariant.color} · Qty {quantity}
            </p>
            <DirhamPrice amount={selectedVariant.price * quantity} size="lg" />
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={adding}
            aria-busy={adding}
            className="flex min-h-[52px] min-w-[160px] shrink-0 items-center justify-center gap-2.5 rounded-[12px] bg-[var(--color-accent-amber)] px-4 text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-accent-amber-hover)] active:bg-[var(--color-accent-amber-hover)] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-text-primary)]"
            style={{ fontSize: "16px", fontWeight: 700 }}
          >
            {adding ? <Spinner aria-hidden="true" /> : <ShoppingCart size={18} strokeWidth={2} aria-hidden="true" />}
            <span>{adding ? "Adding…" : "Add to cart"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
