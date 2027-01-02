"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShoppingCart } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { getVariantImage, type Product, type ProductVariant } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart";
import DirhamPrice from "@/components/ui/DirhamPrice";
import ProductGallery from "@/components/product/pdp/ProductGallery";
import PurchaseRow, { ProductDetails } from "@/components/product/pdp/PurchaseRow";
import ProductTabs, { type ProductTab } from "@/components/product/pdp/ProductTabs";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import { productItem, pushEcommerceEventWhenConsentReady } from "@/lib/analytics/ecommerce";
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
  const purchaseRef = useRef<HTMLDivElement>(null);
  const [purchasePassed, setPurchasePassed] = useState(false);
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
    const actions = purchaseRef.current;
    if (!actions) return;
    // Show the shortcut only when the purchase controls have scrolled away.
    const observer = new IntersectionObserver(([entry]) => {
      setPurchasePassed(entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(actions);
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
    if (await addSelectedItem(quantity)) {
      closeDrawer();
      router.push("/checkout");
    }
  }

  function handleVariantChange(variant: ProductVariant) {
    if (variant.id === selectedVariant.id) return;
    setQuantity((current) => Math.max(1, Math.min(current, variant.stock)));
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
      <div>
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 py-3 text-[13px] text-[var(--color-text-secondary)] md:py-5">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/collection" className="hover:underline">Collection</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="font-semibold text-[var(--color-text-primary)]">{product.name}</span>
        </nav>
        <div className="grid min-w-0 items-start gap-4 md:grid-cols-[minmax(0,1.32fr)_minmax(310px,1fr)] md:gap-7 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-12 xl:gap-16">
          <ProductGallery key={selectedVariant.id} productId={product.id} name={product.name} variant={selectedVariant} />
          <PurchaseRow
            product={product}
            selectedVariant={selectedVariant}
            onVariantChange={handleVariantChange}
            quantity={quantity}
            onQuantityChange={setQuantity}
            actionsRef={purchaseRef}
            busy={adding}
            error={cartError}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        </div>
      </div>
      <ProductDetails product={product} />
      <div className="scroll-mt-28">
        <ProductTabs product={product} activeTab={activeTab} onTabChange={setActiveTab} />
      </div>
      {purchasePassed && !drawerOpen && selectedVariant.stock > 0 && (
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
