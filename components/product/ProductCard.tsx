"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShoppingCart } from "lucide-react";
import DirhamPrice from "@/components/ui/DirhamPrice";
import { Spinner } from "@/components/ui/spinner";
import { useCartStore } from "@/lib/store/cart";
import { getVariantImage, type Product } from "@/lib/data/products";
import { collectionPhoto } from "@/lib/data/collection-photos";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import { useAnalyticsConsent } from "@/providers/AnalyticsConsentContext";
import styles from "./ProductCard.module.css";

type Props = {
  product: Product;
  position: number;
  lit: boolean;
  selectedId?: string;
  onSelect: (id: string) => void;
  onOpen: () => void;
};

const sizes =
  "(min-width: 1280px) 390px, (min-width: 1024px) calc((100vw - 112px) / 3), (min-width: 768px) calc((100vw - 96px) / 3), calc((100vw - 52px) / 2)";

export default function ProductCard({
  product,
  position,
  lit,
  selectedId,
  onSelect,
  onOpen,
}: Props) {
  const imageLink = useRef<HTMLAnchorElement>(null);
  const seen = useRef(false);
  const consent = useAnalyticsConsent();
  const variant = product.variants.find((v) => v.id === selectedId) ?? product.variants[0];
  const colour = variant.color.split(" · ")[0];
  const label = product.name + " in " + colour;
  const href = `/product/${product.slug}?variant=${encodeURIComponent(variant.id)}`;
  const src = collectionPhoto(variant, lit);
  const [loaded, setLoaded] = useState(src);
  const [failed, setFailed] = useState<string>();
  const shown = failed === src ? variant.collectionImage : src;
  const addItem = useCartStore((s) => s.addItem);
  const openDrawer = useCartStore((s) => s.openDrawer);
  const adding = useCartStore((s) => s.pending.includes(variant.id));
  const soldOut = variant.stock < 1;

  useEffect(() => {
    const image = imageLink.current;
    if (
      seen.current ||
      !image ||
      consent !== "granted" ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    // Count a card once, after a continuous second in view. Short scrolls and
    // background tabs shouldn't register a full collection of impressions.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = false;
    function check() {
      clearTimeout(timer);
      if (seen.current || document.hidden || !visible) return;
      timer = setTimeout(() => {
        seen.current = true;
        observer.disconnect();
        capture(analyticsEvents.productImpression, {
          product_id: product.id,
          product_name: product.name,
          category: product.category,
          variant_id: variant.id,
          price: variant.price,
          currency: "AED",
          position,
          lights_on: lit,
          layout: "light-switch",
        });
      }, 1000);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        check();
      },
      { threshold: 0.5 }
    );
    observer.observe(image);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", check);
    };
  }, [consent, product, position, lit, variant]);

  function open(source: "card_image" | "card_title" | "card_cta") {
    onOpen();
    capture(analyticsEvents.productLinkClicked, {
      source,
      product_name: product.name,
      variant_id: variant.id,
      destination: href,
      position,
      lights_on: lit,
    });
  }

  async function add() {
    if (adding || soldOut) return;
    const result = addItem({
      id: variant.id,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      variantColor: variant.color,
      price: variant.price,
      quantity: 1,
      image: getVariantImage(variant),
    });
    openDrawer();
    if (await result) {
      capture(analyticsEvents.productAddedToCart, {
        product_id: product.id,
        product_name: product.name,
        category: product.category,
        price: variant.price,
        currency: "AED",
        quantity: 1,
        cart_value: useCartStore.getState().total(),
        variant_id: variant.id,
        source: "collection_quick_add",
        position,
        lights_on: lit,
      });
    }
  }

  return (
    <article aria-label={label} className={styles.card}>
      <Link
        ref={imageLink}
        href={href}
        prefetch={false}
        onClick={() => open("card_image")}
        aria-label={`View ${label}`}
        className={`media-rounded ${styles.photo}`}
      >
        {/* Keep the decoded image in place while the next colour or exposure loads. */}
        {(loaded === shown ? [shown] : [loaded, shown]).map((path) => (
          <Image
            key={path}
            src={path}
            alt={path === shown ? label + (lit && src === shown ? ", lit" : ", unlit") : ""}
            fill
            sizes={sizes}
            className={styles.image}
            data-ready={path === loaded}
            loading={position <= 2 ? "eager" : "lazy"}
            fetchPriority={position === 1 ? "high" : "auto"}
            onLoad={(event) => {
              if (path !== shown || !event.currentTarget.isConnected) return;
              setLoaded(path);
            }}
            onError={() => {
              if (path === src) setFailed(src);
            }}
          />
        ))}
        {product.badge && (
          <span className={`type-badge ${styles.badge}`} data-badge={product.badge}>
            {product.badge}
          </span>
        )}
        {failed === src && <span className={styles.unavailable}>Preview unavailable</span>}
      </Link>
      <Link
        href={href}
        prefetch={false}
        className={styles.summary}
        onClick={() => open("card_title")}
      >
        <h2 className="type-title-sm">{product.name}</h2>
        <span className={styles.price}>
          <DirhamPrice amount={variant.price} />
        </span>
        <span aria-live="polite" className={styles.colour}>
          {colour}
        </span>
        <span className={styles.measure}>
          Ø {product.dimensions.widthCm} cm × H {product.dimensions.heightCm} cm
        </span>
      </Link>
      {product.variants.length > 1 ? (
        <div role="group" aria-label={product.name + " colours"} className={styles.swatches}>
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              title={v.color}
              aria-label={`View ${product.name} in ${v.color}`}
              aria-pressed={v.id === variant.id}
              onClick={() => {
                if (v.id === variant.id) return;
                onSelect(v.id);
                capture(analyticsEvents.productOptionSelected, {
                  product_id: product.id,
                  option_type: "color",
                  option_value: v.color,
                  variant_id: v.id,
                  price: v.price,
                  currency: "AED",
                  position,
                  lights_on: lit,
                });
              }}
            >
              <span style={{ backgroundColor: v.colorHex }} />
            </button>
          ))}
        </div>
      ) : (
        <p className={styles.detail}>
          {variant.id === "3-pink-weave"
            ? "Weave-textured shade"
            : variant.id === "1-smoke-grey"
              ? "Patterned base"
              : "Single finish"}
        </p>
      )}
      <div className={styles.actions}>
        <Link
          aria-label={"View lamp details for " + label}
          href={href}
          prefetch={false}
          className={styles.view}
          onClick={() => open("card_cta")}
        >
          View lamp <ArrowRight size={17} strokeWidth={1.7} aria-hidden="true" />
        </Link>
        <button
          type="button"
          aria-label={soldOut ? `${label} sold out` : `Add ${label} to cart`}
          disabled={adding || soldOut}
          aria-busy={adding}
          title={soldOut ? "Sold out" : "Add to cart"}
          className={styles.add}
          data-sold-out={soldOut}
          onClick={add}
        >
          {adding ? (
            <Spinner className="size-4" />
          ) : (
            <ShoppingCart size={17} strokeWidth={1.7} aria-hidden="true" />
          )}
          <span>{soldOut ? "Sold out" : "Add to cart"}</span>
        </button>
      </div>
    </article>
  );
}
