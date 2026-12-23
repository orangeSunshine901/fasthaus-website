"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Tooltip } from "radix-ui";
import { getVariantImage, type Product, type ProductVariant } from "@/lib/data/products";
import DirhamPrice from "@/components/ui/DirhamPrice";
import { Spinner } from "@/components/ui/spinner";
import { useCartStore } from "@/lib/store/cart";
import { capture } from "@/lib/analytics/client";
import { useAnalyticsConsent } from "@/providers/AnalyticsConsentContext";
import { analyticsEvents } from "@/lib/analytics/events";

type Props = {
  product: Product;
  compact?: boolean;
  designNote?: string;
};

const badgeStyles: Record<string, { bg: string; color: string; border?: string }> = {
  NEW: { bg: "var(--color-accent-amber)", color: "#fff" },
  SALE: { bg: "var(--color-highlight)", color: "var(--color-text-primary)" },
  BESTSELLER: {
    bg: "transparent",
    color: "var(--color-accent-amber)",
    border: "1px solid var(--color-accent-amber)",
  },
};

export default function ProductCard({ product, compact = false, designNote }: Props) {
  const consent = useAnalyticsConsent();
  const cardImage = useRef<HTMLAnchorElement>(null);
  const lastImpression = useRef<string | null>(null);
  const clipId = useId();
  const [hovered, setHovered] = useState(false);
  const defaultVariant = product.variants[0];
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant>(defaultVariant);
  const reducedMotion = useReducedMotion();
  const badge = product.badge ? badgeStyles[product.badge] : null;
  const productHref = `/product/${product.slug}?variant=${encodeURIComponent(selectedVariant.id)}`;

  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const adding = useCartStore((s) => s.pending.includes(selectedVariant.id));

  useEffect(() => {
    const image = cardImage.current;
    if (consent !== "granted" || !image || typeof IntersectionObserver === "undefined") return;
    const key = product.id + ":" + defaultVariant.id;
    if (lastImpression.current === key) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting || entry.intersectionRatio < 0.5 || lastImpression.current === key) return;
      lastImpression.current = key;
      observer.disconnect();
      capture(analyticsEvents.productImpression, {
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        variant_id: defaultVariant.id,
        price: defaultVariant.price,
        currency: "AED",
      });
    }, { threshold: 0.5 });
    observer.observe(image);
    return () => observer.disconnect();
  }, [consent, defaultVariant.id, defaultVariant.price, product.category, product.id, product.name]);

  function trackProductLink(source: "card_image" | "card_title") {
    capture(analyticsEvents.productLinkClicked, {
      source,
      product_name: product.name,
      variant_id: selectedVariant.id,
      destination: productHref,
    });
  }

  function handleVariantSelect(variant: ProductVariant) {
    if (variant.id === selectedVariant.id) return;
    setSelectedVariant(variant);
    capture(analyticsEvents.productOptionSelected, {
      product_id: product.id,
      option_type: "color",
      option_value: variant.color,
      price: variant.price,
      currency: "AED",
    });
  }

  async function handleAddToCart() {
    const addingItem = addItem({
      id: selectedVariant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantColor: selectedVariant.color,
      price: selectedVariant.price,
      quantity: 1,
      image: getVariantImage(selectedVariant),
    });
    openDrawer();
    const added = await addingItem;
    if (added) {
      capture(analyticsEvents.productAddedToCart, {
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        price: selectedVariant.price,
        currency: "AED",
        quantity: 1,
        cart_value: selectedVariant.price,
      });
    }
  }

  return (
    <div className="relative">
      <Link
        ref={cardImage}
        href={productHref}
        onClick={() => trackProductLink("card_image")}
        className="group block"
        aria-label={`View ${product.name} in ${selectedVariant.color}`}
      >
        <div
          className="media-rounded relative overflow-hidden"
          style={{
            aspectRatio: compact ? "1" : "4/5",
            backgroundColor: "var(--color-surface-muted)",
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={selectedVariant.id}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.5, ease: "easeInOut" }}
            >
              <picture className="relative block h-full">
                {!compact && selectedVariant.collectionMobileImage && (
                  <source
                    media="(max-width: 767px)"
                    sizes="50vw"
                    srcSet={getImageProps({
                      src: selectedVariant.collectionMobileImage,
                      alt: "",
                      fill: true,
                      sizes: "50vw",
                    }).props.srcSet}
                  />
                )}
                <Image
                  src={selectedVariant.collectionImage}
                  alt={`${product.name} in ${selectedVariant.color}`}
                  width={1080}
                  height={1080}
                  className="absolute inset-0 h-full w-full object-cover"
                  sizes={
                    compact
                      ? "(min-width: 1280px) 25vw, 50vw"
                      : "(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw"
                  }
                />
              </picture>
            </motion.div>
          </AnimatePresence>
          {badge && (
            <span
              className="type-badge absolute left-3 top-3 rounded-full px-2 py-1"
              style={{ backgroundColor: badge.bg, color: badge.color, border: badge.border }}
            >
              {product.badge}
            </span>
          )}
          <div
            className={`absolute inset-x-0 bottom-[8px] flex translate-y-0 justify-center opacity-100 transition-[transform,opacity] duration-300 ease-out ${
              hovered ? "md:translate-y-0 md:opacity-100" : "pointer-fine:md:translate-y-[150%] pointer-fine:md:opacity-0"
            }`}
          >
            <div className="glass-surface glass-cta-surface relative inline-flex items-center justify-center gap-1 overflow-hidden rounded-full px-3 py-2">
              <div className="text-center justify-start text-white text-sm font-medium font-[var(--font-satoshi)] leading-5">
                {compact ? "View lamp" : "View Product"}
              </div>
              <div className="w-5 h-5 relative">
                <Image
                  src="/ArrowRight.svg"
                  alt=""
                  width={20}
                  height={20}
                  className="h-full w-full object-contain"
                  style={{ aspectRatio: "1 / 1" }}
                />
              </div>
            </div>
          </div>
        </div>
      </Link>

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={adding}
        aria-label={`Add ${product.name} to cart`}
        className="group absolute top-4 right-4 z-20 grid h-7 w-7 place-items-center pointer-coarse:top-2 pointer-coarse:right-2 pointer-coarse:h-11 pointer-coarse:w-11"
      >
        {adding ? (
          <Spinner className="mx-auto size-4 text-[var(--color-accent-amber)]" />
        ) : (
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-7 w-7"
          >
            <rect
              x="0.5"
              y="0.5"
              width="27"
              height="27"
              rx="7.5"
              fill="none"
              className="stroke-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-accent-amber)]"
            />
            <g clipPath={`url(#${clipId})`}>
              <path
                d="M18.548 15.1243C18.347 15.0688 18.1415 15.185 18.086 15.3845L17.9232 15.9695C17.8737 16.1345 17.7252 16.25 17.5625 16.25H11.975C11.8032 16.25 11.651 16.127 11.6135 15.9583L10.6745 11.75H12.125C12.332 11.75 12.5 11.582 12.5 11.375C12.5 11.168 12.332 11 12.125 11H10.5072L10.3692 10.3798C10.2582 9.8705 9.79775 9.5 9.275 9.5H8.375C8.168 9.5 8 9.668 8 9.875C8 10.082 8.168 10.25 8.375 10.25H9.275C9.4475 10.25 9.59975 10.3723 9.6365 10.5418L10.8815 16.1218C10.9947 16.6303 11.4545 17 11.975 17H17.5625C18.053 17 18.497 16.6655 18.6432 16.178L18.8082 15.5855C18.8645 15.386 18.7482 15.179 18.548 15.1243Z"
                className="fill-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-bg)]"
              />
              <path
                d="M12.875 17.75C12.2547 17.75 11.75 18.2547 11.75 18.875C11.75 19.4953 12.2547 20 12.875 20C13.4953 20 14 19.4953 14 18.875C14 18.2547 13.4953 17.75 12.875 17.75ZM12.875 19.25C12.668 19.25 12.5 19.082 12.5 18.875C12.5 18.668 12.668 18.5 12.875 18.5C13.082 18.5 13.25 18.668 13.25 18.875C13.25 19.082 13.082 19.25 12.875 19.25Z"
                className="fill-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-bg)]"
              />
              <path
                d="M16.625 17.75C16.0047 17.75 15.5 18.2547 15.5 18.875C15.5 19.4953 16.0047 20 16.625 20C17.2453 20 17.75 19.4953 17.75 18.875C17.75 18.2547 17.2453 17.75 16.625 17.75ZM16.625 19.25C16.418 19.25 16.25 19.082 16.25 18.875C16.25 18.668 16.418 18.5 16.625 18.5C16.832 18.5 17 18.668 17 18.875C17 19.082 16.832 19.25 16.625 19.25Z"
                className="fill-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-bg)]"
              />
              <path
                d="M16.625 8C14.7643 8 13.25 9.51425 13.25 11.375C13.25 13.2358 14.7643 14.75 16.625 14.75C18.4857 14.75 20 13.2358 20 11.375C20 9.51425 18.4857 8 16.625 8ZM16.625 14C15.1775 14 14 12.8225 14 11.375C14 9.9275 15.1775 8.75 16.625 8.75C18.0725 8.75 19.25 9.9275 19.25 11.375C19.25 12.8225 18.0725 14 16.625 14Z"
                className="fill-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-bg)]"
              />
              <path
                d="M18.125 11H17V9.875C17 9.668 16.832 9.5 16.625 9.5C16.418 9.5 16.25 9.668 16.25 9.875V11H15.125C14.918 11 14.75 11.168 14.75 11.375C14.75 11.582 14.918 11.75 15.125 11.75H16.25V12.875C16.25 13.082 16.418 13.25 16.625 13.25C16.832 13.25 17 13.082 17 12.875V11.75H18.125C18.332 11.75 18.5 11.582 18.5 11.375C18.5 11.168 18.332 11 18.125 11Z"
                className="fill-[var(--color-accent-amber)] transition-colors duration-150 ease-out group-hover:fill-[var(--color-bg)]"
              />
            </g>
            <defs>
              <clipPath id={clipId}>
                <rect width="28" height="28" rx="8" fill="white" />
              </clipPath>
            </defs>
          </svg>
        )}
      </button>

      <div className="mt-3 space-y-1.5">
        <Link
          href={productHref}
          onClick={() => trackProductLink("card_title")}
          className={
            compact
              ? "flex flex-wrap items-baseline justify-between gap-x-2"
              : "flex items-center justify-between"
          }
        >
          <span className="type-title-sm" style={{ color: "var(--color-text-primary)" }}>
            {product.collectionTitle ?? product.name}
          </span>
          <DirhamPrice
            amount={selectedVariant.price}
            compareAmount={selectedVariant.comparePrice}
            size={compact ? "sm" : "base"}
          />
        </Link>
        {designNote && (
          <p className="type-body-sm text-[var(--color-text-secondary)]">{designNote}</p>
        )}

        <Tooltip.Provider delayDuration={0}>
          <div className={compact ? "flex items-center pt-0.5" : "flex items-center gap-2 pt-0.5 pointer-coarse:gap-0"}>
            {product.variants.map((variant) => (
              <Tooltip.Root key={variant.id}>
                <Tooltip.Trigger asChild>
                  <button
                    type="button"
                    onClick={() => handleVariantSelect(variant)}
                    className={
                      compact
                        ? "group grid h-11 w-11 max-w-[25%] place-items-center rounded-full"
                        : "group grid h-4 w-4 place-items-center rounded-full pointer-coarse:h-11 pointer-coarse:w-11"
                    }
                    aria-label={`View ${product.name} in ${variant.color}`}
                    aria-pressed={selectedVariant.id === variant.id}
                  >
                    <span
                      className={`h-4 w-4 rounded-full border transition-transform duration-200 ${selectedVariant.id === variant.id ? "" : "group-hover:scale-[1.2]"}`}
                      style={{
                        backgroundColor: variant.colorHex,
                        borderColor: "var(--color-border)",
                        outline: selectedVariant.id === variant.id ? "2px solid var(--color-accent-amber)" : "none",
                        outlineOffset: "2px",
                      }}
                    />
                  </button>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content
                    sideOffset={6}
                    className="z-50 rounded-md bg-[var(--color-text-primary)] px-2.5 py-1.5 text-xs font-medium text-white shadow-md"
                  >
                    {variant.color}
                    <Tooltip.Arrow className="fill-[var(--color-text-primary)]" />
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            ))}
          </div>
        </Tooltip.Provider>
      </div>
    </div>
  );
}
