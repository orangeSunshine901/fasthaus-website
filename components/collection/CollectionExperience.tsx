"use client";

import { useEffect, useState, type ReactNode } from "react";
import posthog from "posthog-js";
import CollectionHero, { type CollectionHeroSlide } from "./CollectionHero";
import ProductCard from "@/components/product/ProductCard";
import {
  mobileCollectionLayoutFlag,
  rememberMobileCollectionExposure,
} from "@/lib/analytics/mobile-collection-layout";
import type { Product } from "@/lib/data/products";
import { useAnalyticsConsent } from "@/providers/AnalyticsConsentContext";

type Layout = "control" | "grid-first";

type Props = {
  products: Product[];
  slides: [CollectionHeroSlide, ...CollectionHeroSlide[]];
  breadcrumbs: ReactNode;
};

const storefrontHosts = ["www.fasthaus.ae", "fasthaus.ae"];
const mobileViewport = "(max-width: 767px)";

const cardOrder: Record<string, number> = {
  "nasaq-lamp": 0,
  "nujaj-desk-lamp": 1,
  "3-pink-weave": 2,
  "1-smoke-grey": 3,
};

const designNotes: Record<string, string> = {
  "nasaq-lamp": "Stacked silhouette",
  "nujaj-desk-lamp": "Translucent fluted shade",
  "3-pink-weave": "Pink base, weave-textured shade",
  "1-smoke-grey": "Patterned base, fluted shade",
  "hamrah-lamp": "Pearl-inspired form",
  "kasane-lamp": "Rippled shade",
};

function rankCard(product: Product) {
  return cardOrder[product.variants[0].id] ?? cardOrder[product.slug] ?? 4;
}

export default function CollectionExperience({ products, slides, breadcrumbs }: Props) {
  const consent = useAnalyticsConsent();
  const [assignment, setAssignment] = useState<Layout>();
  const gridFirst = consent === "granted" && assignment === "grid-first";

  useEffect(() => {
    if (
      consent !== "granted" ||
      !process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN ||
      !storefrontHosts.includes(window.location.hostname)
    ) {
      return;
    }

    const viewport = window.matchMedia(mobileViewport);
    const updateLayout = () => {
      const flag = viewport.matches
        ? posthog.getFeatureFlag(mobileCollectionLayoutFlag, { send_event: false })
        : undefined;
      setAssignment(flag === "control" || flag === "grid-first" ? flag : undefined);
    };

    const unsubscribe = posthog.onFeatureFlags(updateLayout);
    viewport.addEventListener("change", updateLayout);

    return () => {
      unsubscribe();
      viewport.removeEventListener("change", updateLayout);
    };
  }, [consent]);

  useEffect(() => {
    if (consent !== "granted" || !assignment || !window.matchMedia(mobileViewport).matches) return;
    if (posthog.getFeatureFlag(mobileCollectionLayoutFlag, { send_event: false }) !== assignment) return;

    // Let the SDK record exposure only after the assigned layout has rendered.
    if (rememberMobileCollectionExposure()) posthog.getFeatureFlag(mobileCollectionLayoutFlag);
  }, [assignment, consent]);

  const cards = gridFirst ? [...products].sort((a, b) => rankCard(a) - rankCard(b)) : products;
  const grid = (
    <div
      key="products"
      className={gridFirst ? "container-page pt-5 pb-8" : "container-page py-8 md:py-12"}
      data-collection-layout={gridFirst ? "grid-first" : "control"}
    >
      {breadcrumbs}
      <div className={gridFirst ? "mb-5" : "mb-8"}>
        <div>
          <h1
            className={gridFirst ? "type-display-xl text-balance" : "type-display-xl"}
            style={{ color: "var(--color-text-primary)" }}
          >
            {gridFirst ? "Table lamps made and designed in the UAE" : "Collection"}
          </h1>
          <p className="type-body-sm mt-1" style={{ color: "var(--color-text-secondary)" }}>
            {gridFirst
              ? "Select a colour to see it on the lamp."
              : "Browse our full collection of considered everyday lighting, built to last and made to love."}
          </p>
        </div>
      </div>
      <div
        className={
          gridFirst
            ? "grid grid-cols-2 gap-x-3 gap-y-6 xl:grid-cols-4"
            : "grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-6 xl:grid-cols-4"
        }
      >
        {cards.map((product) => (
          <ProductCard
            key={`${product.id}-${product.variants[0].id}`}
            product={product}
            compact={gridFirst}
            designNote={
              gridFirst ? designNotes[product.variants[0].id] ?? designNotes[product.slug] : undefined
            }
          />
        ))}
      </div>
    </div>
  );
  const hero = <CollectionHero key="carousel" slides={slides} belowGrid={gridFirst} />;

  return gridFirst ? [grid, hero] : [hero, grid];
}
