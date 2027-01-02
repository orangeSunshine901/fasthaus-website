"use client";

import Image, { getImageProps } from "next/image";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Lightbulb, LightbulbOff, Maximize2 } from "lucide-react";
import { Dialog } from "radix-ui";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import { getProductGallery } from "@/lib/data/product-gallery";
import type { ProductVariant } from "@/lib/data/products";
import PhotoViewer from "./PhotoViewer";
import styles from "./ProductGallery.module.css";

type Props = { productId: string; name: string; variant: ProductVariant };

export default function ProductGallery({ productId, name, variant }: Props) {
  const photos = getProductGallery(variant);
  const [viewport, api] = useEmblaCarousel({
    loop: photos.length > 1,
    watchDrag: (_, event) => !("touches" in event && event.touches.length > 1),
  });
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const photo = photos[index];
  const switchTo = photo.switchTo;
  const title = `${name} in ${variant.color}`;
  const current = `${index + 1} / ${photos.length}`;

  useEffect(() => {
    if (!api) return;
    const onSelect = () => {
      const next = api.selectedScrollSnap();
      setIndex(next);
      capture(analyticsEvents.productImageViewed, {
        product_id: productId,
        variant_id: variant.id,
        image_index: next,
        source: "product_detail",
      });
    };
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, productId, variant.id]);

  useEffect(() => {
    const container = strip.current;
    const thumb = container?.children[index] as HTMLElement | undefined;
    if (!container || !thumb) return;
    if (
      thumb.offsetLeft < container.scrollLeft ||
      thumb.offsetLeft + thumb.offsetWidth > container.scrollLeft + container.clientWidth
    ) {
      container.scrollLeft = thumb.offsetLeft - (container.clientWidth - thumb.offsetWidth) / 2;
    }
  }, [index]);

  function select(next: number, instant = false) {
    const jump =
      instant || expanded || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    api?.scrollTo((next + photos.length) % photos.length, jump);
  }

  function keys(event: KeyboardEvent) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      select(index + (event.key === "ArrowRight" ? 1 : -1));
    }
  }

  const arrows = photos.length > 1 && (
    <>
      <button type="button" aria-label="Previous photo" onClick={() => select(index - 1)}>
        <ArrowLeft aria-hidden size={20} />
      </button>
      <span className={styles.count} aria-hidden>
        {current}
      </span>
      <button type="button" aria-label="Next photo" onClick={() => select(index + 1)}>
        <ArrowRight aria-hidden size={20} />
      </button>
    </>
  );

  return (
    <Dialog.Root open={expanded} onOpenChange={setExpanded}>
      <section
        aria-label={`${title} photos`}
        aria-roledescription="carousel"
        className={styles.gallery}
        onKeyDown={keys}
      >
        <div className={styles.stage}>
          <div className={styles.viewport} ref={viewport}>
            <div className={styles.track}>
              {photos.map((item, i) => {
                // Inactive slides reuse thumbnails until selected.
                const small = i !== index && i !== 0;
                // Keep the same mobile sources as the former full-width gallery.
                const mobile =
                  !small &&
                  getImageProps({
                    src: item.mobileSrc,
                    alt: "",
                    width: 864,
                    height: 1147,
                    sizes: "(max-width: 440px) 100vw, 440px",
                    unoptimized: item.mobileOptimized,
                  }).props;
                return (
                  <div
                    className={styles.slide}
                    data-studio={item.light}
                    data-portrait={item.portraitLead || undefined}
                    key={item.src}
                    aria-hidden={index !== i}
                  >
                    <picture>
                      {mobile && (
                        <source
                          media="(max-width:767px)"
                          sizes={mobile.sizes}
                          srcSet={mobile.srcSet ?? mobile.src}
                        />
                      )}
                      <Image
                        src={item.src}
                        alt={`${title}, ${item.label}`}
                        fill
                        draggable={false}
                        unoptimized={!small && item.unoptimized}
                        sizes={
                          small
                            ? "64px"
                            : "(min-width:1280px) 1200px, (min-width:768px) 94vw, 100vw"
                        }
                        loading={i === 0 ? "eager" : "lazy"}
                        fetchPriority={i === 0 ? "high" : "auto"}
                      />
                    </picture>
                  </div>
                );
              })}
            </div>
          </div>
          {switchTo !== undefined && (
            <button
              type="button"
              className={styles.light}
              role="switch"
              aria-label="Show lamp lit"
              aria-checked={photo.light === "on"}
              onClick={() => select(switchTo, true)}
            >
              <span className={styles.toggle} aria-hidden>
                <span>
                  {photo.light === "on" ? <Lightbulb size={14} /> : <LightbulbOff size={14} />}
                </span>
              </span>
              Light {photo.light}
            </button>
          )}
          <Dialog.Trigger asChild>
            <button type="button" aria-label="Enlarge photo" className={styles.expand}>
              <Maximize2 size={18} aria-hidden />
            </button>
          </Dialog.Trigger>
        </div>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {current} · {photo.label}
        </span>
        {photos.length > 1 && (
          <div className={styles.controls}>
            <div ref={strip} className={styles.thumbs}>
              {photos.map((item, i) => (
                <button
                  type="button"
                  aria-label={`Show photo ${i + 1}, ${item.label}`}
                  key={item.src}
                  aria-current={i === index ? "true" : undefined}
                  onClick={() => select(i, true)}
                >
                  <span>
                    <Image src={item.src} fill sizes="64px" alt="" draggable={false} />
                  </span>
                </button>
              ))}
            </div>
            <div className={styles.arrows}>{arrows}</div>
          </div>
        )}
      </section>
      <PhotoViewer title={title} photo={photo} onKeyDown={keys} current={current}>
        {arrows}
      </PhotoViewer>
    </Dialog.Root>
  );
}
