"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { Lightbulb, LightbulbOff, Truck } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import type { Product } from "@/lib/data/products";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents, collectionLayout } from "@/lib/analytics/events";
import styles from "./Collection.module.css";

type Props = { products: Product[]; title: string; breadcrumbs: ReactNode };
type Selection = { lit: boolean; colours: Record<string, string> };
const defaults: Selection = { lit: false, colours: {} };

// Save only in this tab's history entry. A new visit starts fresh, and the
// framework keeps its router state, query string, fragment and campaign tags.
function remember(selection: Selection, scroll = window.scrollY) {
  try {
    window.history.replaceState(
      {
        ...window.history.state,
        fasthausGrid: { selection, scroll, path: window.location.pathname },
      },
      ""
    );
  } catch {
    // Browsing and colour selection still work if history storage is restricted.
  }
}

export default function CollectionExperience({ products, title, breadcrumbs }: Props) {
  const [selection, setSelection] = useState<Selection>(defaults);
  useLayoutEffect(() => {
    const saved = window.history.state?.fasthausGrid;
    if (saved?.path !== window.location.pathname || !saved.selection?.colours) return;
    const frame = requestAnimationFrame(() => {
      setSelection(saved.selection);
      if (Number.isFinite(saved.scroll))
        window.scrollTo({ top: saved.scroll, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function setLights(lit: boolean) {
    if (selection.lit === lit) return;
    const next = { ...selection, lit };
    setSelection(next);
    remember(next);
    capture(analyticsEvents.collectionLightChanged, {
      layout: collectionLayout,
      lights_on: lit,
      product_count: products.length,
    });
  }

  return (
    <section
      className={`container-page ${styles.collection}`}
      aria-labelledby="collection-title"
      data-collection-layout={collectionLayout}
    >
      {breadcrumbs}
      <div className={styles.heading}>
        <h1 id="collection-title" className="type-display-xl">
          {title}
        </h1>
        <button
          type="button"
          role="switch"
          aria-label="Collection lights"
          aria-checked={selection.lit}
          aria-controls="lamp-grid"
          className={styles.lightSwitch}
          onClick={() => setLights(!selection.lit)}
        >
          <span aria-hidden="true">Lights {selection.lit ? "on" : "off"}</span>
          <span className={styles.track} aria-hidden="true">
            <span className={styles.thumb}>
              {selection.lit ? <Lightbulb size={15} /> : <LightbulbOff size={15} />}
            </span>
          </span>
        </button>
      </div>
      <div className={styles.intro}>
        <p className="type-body-md">Designed and made to order in the UAE.</p>
        <div className={styles.promises}>
          <span>
            <Truck aria-hidden="true" size={17} />
            Free UAE delivery in 3–5 business days
          </span>
          <span>
            <Lightbulb aria-hidden="true" size={17} />
            Warm LED bulb included
          </span>
        </div>
      </div>
      <div className={styles.grid} id="lamp-grid">
        {products.map((product, index) => {
          const key = product.variants[0].id;
          return (
            <ProductCard
              key={key}
              product={product}
              position={index + 1}
              lit={selection.lit}
              selectedId={selection.colours[key]}
              onSelect={(id) => {
                const next = { ...selection, colours: { ...selection.colours, [key]: id } };
                setSelection(next);
                remember(next);
              }}
              onOpen={() => remember(selection)}
            />
          );
        })}
      </div>
    </section>
  );
}
