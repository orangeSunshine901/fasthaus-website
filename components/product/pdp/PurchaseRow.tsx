"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Minus, Plus, Truck, CalendarCheck, ShieldCheck } from "lucide-react";
import type { Product, ProductVariant } from "@/lib/data/products";
import DirhamPrice from "@/components/ui/DirhamPrice";
import { Spinner } from "@/components/ui/spinner";

type Props = {
  product: Product;
  selectedVariant: ProductVariant;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  addOnsTotal?: number;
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
  addOnsTotal = 0,
  busy = false,
  error,
  onAddToCart,
  onBuyNow,
}: Props) {
  const trustItems = [
    { icon: <Truck size={15} />, label: "Free shipping" },
    { icon: <CalendarCheck size={15} />, label: "14-day eligible returns" },
    { icon: <ShieldCheck size={15} />, label: "1-year warranty" },
    {
      icon: (
        <Image
          src="/uae-flag-icon.svg"
          alt=""
          width={15}
          height={15}
          style={{ aspectRatio: "1 / 1" }}
        />
      ),
      label: "Made in the UAE",
    },
  ];

  const productDetails = product.specifications.map(({ label, lines }) => [
    label,
    lines.join(" · "),
  ]);

  return (
    <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_356px] lg:gap-x-12 lg:gap-y-5">
      {/* Product info column: mobile only. From md up the hero shows the name and story. */}
      <div className="flex min-w-0 flex-col gap-5 md:hidden">
        <div className="flex flex-col gap-3">
          <h2
            className="text-[34px] font-extrabold leading-[1.03] tracking-[-0.03em] md:text-[46px]"
            style={{ color: "var(--color-text-primary)" }}
          >
            {product.name}
          </h2>
          <div className="flex items-baseline gap-2.5">
            <DirhamPrice amount={selectedVariant.price} size="xl" />
            <span className="text-[13px] text-[var(--color-text-secondary)]">incl. VAT</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-[16px]">
              <span className="text-[var(--color-text-secondary)]">Colour: </span>
              <span className="font-semibold text-[var(--color-text-primary)]">{selectedVariant.color}</span>
            </p>
            <div className="space-y-1 text-[14px] text-[var(--color-text-secondary)]">
              <p>{product.specifications.find((spec) => spec.label === "Dimensions")?.lines.join(" · ")}</p>
              <p>Warm LED bulb included</p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 border-t border-[var(--color-border)] pt-4">
            <Truck size={18} className="mt-0.5 shrink-0 text-[var(--color-text-primary)]" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-[15px] text-[var(--color-text-primary)]">
                <span className="font-semibold">Arrives in 3–5 business days</span>
              </p>
              <p className="text-[13px] text-[var(--color-text-secondary)]">Free delivery · Made to order</p>
            </div>
          </div>
        </div>
        <p
          className="max-w-[62ch] text-[16.5px] leading-[1.6]"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {product.designStory}
        </p>

        {/* <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {product.features.map((feature) => (
            <div
              key={feature.label}
              className="flex items-center gap-2.5 rounded-[10px] px-3.5 py-3"
              style={{ backgroundColor: "var(--color-surface)" }}
            >
              <Image
                src={feature.icon}
                alt=""
                width={18}
                height={18}
                className="shrink-0"
                style={{ aspectRatio: "1 / 1" }}
              />
              <span
                className="text-[14px] font-semibold"
                style={{ color: "var(--color-text-primary)" }}
              >
                {feature.label}
              </span>
            </div>
          ))}
        </div> */}
      </div>

      {/* Buy box */}
      <div
        className="flex flex-col gap-[18px] rounded-[18px] border bg-white p-6 md:p-7 lg:col-start-2 lg:row-start-1"
        style={{ borderColor: "var(--color-border)" }}
      >
        <p className="hidden text-[14px] font-medium md:block" aria-live="polite">
          Colour: {selectedVariant.color}
        </p>
        <div className="flex flex-col gap-2">
          <span
            className="text-[12.5px] font-bold uppercase tracking-[0.06em]"
            style={{ color: "var(--color-text-secondary)" }}
          >
            Quantity
          </span>
          <div
            className="flex w-full items-center overflow-hidden rounded-[10px] border md:w-fit"
            style={{ borderColor: "var(--color-border)" }}
          >
            <button
              type="button"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              className="pointer-coarse:min-h-11 pointer-coarse:min-w-11 grid h-11 flex-1 place-items-center transition-colors hover:bg-[var(--color-surface)] disabled:opacity-40 md:h-[34px] md:w-[34px] md:flex-none"
              style={{ color: "var(--color-text-secondary)" }}
              aria-label="Decrease quantity"
            >
              <Minus size={14} />
            </button>
            <span
              className="flex-1 text-center text-[15px] font-bold md:w-[34px] md:flex-none"
              style={{ color: "var(--color-text-primary)" }}
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(Math.min(selectedVariant.stock, quantity + 1))}
              disabled={quantity >= selectedVariant.stock}
              className="pointer-coarse:min-h-11 pointer-coarse:min-w-11 grid h-11 flex-1 place-items-center transition-colors hover:bg-[var(--color-surface)] disabled:opacity-40 md:h-[34px] md:w-[34px] md:flex-none"
              style={{ color: "var(--color-text-secondary)" }}
              aria-label="Increase quantity"
            >
              <Plus size={14} />
            </button>
          </div>
        </div>
        <div className="hidden items-baseline gap-2.5 md:flex">
          <DirhamPrice variant="black" amount={selectedVariant.price} size="xl" />
          <span
            className="text-[13px] font-medium"
            style={{ color: "var(--color-text-secondary)" }}
          >
            incl. VAT
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onAddToCart}
            disabled={busy}
            className="flex h-[54px] items-center justify-center gap-2 rounded-[12px] border-[1.5px] bg-white transition-colors hover:bg-[var(--color-surface)] disabled:cursor-wait disabled:opacity-60"
            style={{
              borderColor: "var(--color-text-primary)",
              color: "var(--color-text-primary)",
              fontWeight: 500,
            }}
          >
            {busy ? <Spinner /> : <ShoppingCart size={16} />}
            {busy ? "Adding…" : "Add to cart"}
          </button>
          <button
            type="button"
            onClick={onBuyNow}
            disabled={busy}
            className="flex h-[54px] items-center justify-center rounded-[12px] text-[var(--color-text-primary)] transition-[filter] hover:brightness-95 disabled:cursor-wait disabled:opacity-60"
            style={{ backgroundColor: "var(--color-accent-amber)", fontWeight: 600 }}
          >
            {busy ? (
              <span className="inline-flex items-center gap-2">
                <Spinner /> Preparing…
              </span>
            ) : (
              <>
                Buy now –&nbsp;
                <DirhamPrice
                  amount={selectedVariant.price * quantity + addOnsTotal}
                  size="sm"
                  variant="black"
                  className="font-bold text-[var(--color-text-primary)] text-[16px]"
                />
              </>
            )}
          </button>
          {error && (
            <p
              role="alert"
              className="text-[13px] font-medium"
              style={{ color: "var(--color-error)" }}
            >
              {error}
            </p>
          )}
        </div>

        <div
          className="grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-4"
          style={{ borderColor: "var(--color-border)" }}
        >
          {trustItems.map(({ icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-1.5"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {icon}
              <span className="text-[10px] font-medium md:text-[12px]">{label}</span>
            </div>
          ))}
        </div>

        <p className="text-[13px] leading-relaxed text-[var(--color-text-secondary)] md:hidden">
          Warranty: 12 months on electrical components; 30 days on printed workmanship.{" "}
          <Link href="/legal/warranty" className="underline underline-offset-4">Coverage details</Link>
        </p>
        <div
          className="flex flex-col gap-2 rounded-[14px] p-5"
          style={{ backgroundColor: "var(--color-surface)" }}
        >
          <span className="text-[14px] font-medium" style={{ color: "var(--color-text-primary)" }}>
            Estimated arrival
          </span>
          <span
            className="leading-[1.35] tracking-[-0.02em] font-semibold"
            style={{ color: "var(--color-text-primary)", fontSize: "16px" }}
          >
            3 to 5 business days
          </span>
          <span className="text-[12px] font-light" style={{ color: "var(--color-text-secondary)" }}>
            Made to order · Delivery included
          </span>
          <Link
            href="/legal/shipping"
            className="self-start text-[14px] font-medium text-[var(--color-text-primary)] underline underline-offset-4"
          >
            Shipping details →
          </Link>
        </div>
      </div>

      <div
        className="flex flex-col gap-5 border-t pt-6 lg:col-start-1 lg:row-start-1 lg:border-t-0 lg:pt-0"
        style={{ borderColor: "var(--color-border)" }}
      >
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
      </div>
    </div>
  );
}
