"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Minus, Plus, Truck, Lightbulb, Ruler } from "lucide-react";
import type { Ref } from "react";
import styles from "./PurchaseRow.module.css";
import type { Product, ProductVariant } from "@/lib/data/products";
import DirhamPrice from "@/components/ui/DirhamPrice";
import { Spinner } from "@/components/ui/spinner";

type Props = {
  product: Product;
  selectedVariant: ProductVariant;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onVariantChange: (variant: ProductVariant) => void;
  actionsRef: Ref<HTMLDivElement>;
  busy?: boolean;
  error?: string | null;
  onAddToCart: () => unknown | Promise<unknown>;
  onBuyNow: () => unknown | Promise<unknown>;
};

export default function PurchaseRow({
  product,
  selectedVariant,
  quantity,
  onQuantityChange,
  onVariantChange,
  actionsRef,
  busy = false,
  error,
  onAddToCart,
  onBuyNow,
}: Props) {
  const { stock, color, price } = selectedVariant;
  const soldOut = stock < 1;
  return (
    <section className={styles.summary} aria-labelledby="product-title">
      <div className={styles.heading}>
        <h1 id="product-title">{product.name}</h1>
        <div className={styles.price} aria-live="polite" aria-atomic="true">
          <DirhamPrice amount={price} size="xl" className={styles.amount} />
          <span>incl. VAT</span>
        </div>
      </div>
      <p className={styles.story}>{product.designStory}</p>
      <div className={styles.colours}>
        <div aria-live="polite" aria-atomic="true">
          <span>Colour</span> <strong>{color}</strong>
        </div>
        <div className={styles.swatches} role="group" aria-label="Choose lamp colour">
          {product.variants.map((variant) => (
            <button
              type="button"
              key={variant.id}
              title={variant.color}
              aria-label={`View ${product.name} in ${variant.color}`}
              aria-pressed={variant.id === selectedVariant.id}
              onClick={() => onVariantChange(variant)}
            >
              <span style={{ backgroundColor: variant.colorHex }} />
            </button>
          ))}
        </div>
      </div>
      <div className={styles.actions} ref={actionsRef}>
        <div role="group" aria-label="Quantity" className={styles.quantity}>
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => onQuantityChange(quantity - 1)}
            disabled={busy || quantity <= 1}
          >
            <Minus aria-hidden size={16} />
          </button>
          <output aria-label="Quantity">{quantity}</output>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => onQuantityChange(quantity + 1)}
            disabled={busy || quantity >= stock}
          >
            <Plus aria-hidden size={16} />
          </button>
        </div>
        <button
          type="button"
          className={styles.add}
          onClick={onAddToCart}
          disabled={busy || soldOut}
          aria-busy={busy}
        >
          {busy ? (
            <Spinner aria-hidden />
          ) : (
            <ShoppingCart size={18} strokeWidth={1.8} aria-hidden />
          )}
          {soldOut ? "Sold out" : busy ? "Adding…" : "Add to cart"}
        </button>
        {!soldOut && (
          <button
            type="button"
            className={styles.buy}
            onClick={onBuyNow}
            disabled={busy}
            aria-busy={busy}
          >
            Buy now <span className={styles.divider} aria-hidden="true" />
            <DirhamPrice amount={price * quantity} size="base" className="font-bold" />
          </button>
        )}
        {error && (
          <p role="alert" className={styles.error}>
            {error}
          </p>
        )}
      </div>
      <div className={styles.facts}>
        <div>
          <Truck aria-hidden size={19} />
          <span>
            Free UAE delivery in <strong>3–5 business days</strong>
          </span>
        </div>
        <div>
          <Lightbulb aria-hidden size={19} />
          <span>Warm dimmable LED bulb included</span>
        </div>
        <div>
          <Ruler aria-hidden size={19} />
          <span>
            Ø {product.dimensions.widthCm} cm × H {product.dimensions.heightCm} cm
          </span>
        </div>
      </div>
      <div className={styles.policies}>
        <div>
          <Image src="/uae-flag-icon.svg" alt="" width={17} height={17} />
          Made to order in the UAE
        </div>
        <div>
          <Link href="/legal/shipping">Shipping</Link>
          <Link href="/legal/refunds">14-day eligible returns</Link>
          <Link href="/legal/warranty">1-year electrical warranty</Link>
        </div>
      </div>
    </section>
  );
}

export function ProductDetails({ product }: { product: Product }) {
  const productDetails = product.specifications.map(({ label, lines }) => [
    label,
    lines.join(" · "),
  ]);
  return (
    <section className="flex flex-col gap-5 border-t border-[var(--color-border)] pt-7 lg:pt-10">
      <h2
        className="text-[20px] font-medium tracking-[-0.015em]"
        style={{ color: "var(--color-text-primary)" }}
      >
        Product details
      </h2>
      <div className="grid items-stretch gap-6 sm:grid-cols-[minmax(220px,0.9fr)_minmax(0,1.15fr)] sm:gap-9">
        <div className="relative aspect-square w-[70%] justify-self-center overflow-hidden rounded-[14px] md:w-full">
          <Image
            src={product.dimensions.image}
            alt={`Outline drawing of the ${product.name} lamp showing its dimensions`}
            width={1676}
            height={1676}
            sizes="(max-width: 639px) 70vw, (max-width: 767px) 35vw, 360px"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="grid content-center grid-cols-[105px_minmax(0,1fr)] text-[14px] md:grid-cols-[125px_minmax(0,1fr)] md:text-[15px]">
          {productDetails.map(([label, value], index) => {
            const border = index < productDetails.length - 1 ? "border-b" : "";
            return (
              <div key={label} className="contents">
                <span
                  className={`${border} py-3`}
                  style={{
                    color: "var(--color-text-secondary)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  {label}
                </span>
                <span
                  className={`${border} py-3 font-normal leading-[1.45]`}
                  style={{
                    color: "var(--color-text-primary)",
                    borderColor: "var(--color-border)",
                  }}
                >
                  {value}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
