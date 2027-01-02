"use client";

import type { KeyboardEventHandler, ReactNode } from "react";
import Image from "next/image";
import { Minus, Plus, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import type { GalleryPhoto } from "@/lib/data/product-gallery";
import styles from "./ProductGallery.module.css";

type Props = {
  title: string;
  photo: GalleryPhoto;
  current: string;
  onKeyDown: KeyboardEventHandler<HTMLDivElement>;
  children: ReactNode;
};

export default function PhotoViewer({ title, photo, current, onKeyDown, children }: Props) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay} />
      <Dialog.Content className={styles.viewer} aria-describedby={undefined} onKeyDown={onKeyDown}>
        <div className={styles.toolbar}>
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close asChild>
            <button type="button" aria-label="Close photo viewer">
              <X aria-hidden size={23} />
            </button>
          </Dialog.Close>
        </div>
        <TransformWrapper
          key={photo.src}
          minScale={1}
          maxScale={4}
          doubleClick={{ mode: "toggle", step: 1, animationTime: 0 }}
          wheel={{ disabled: true }}
        >
          {({ zoomIn, zoomOut }) => (
            <>
              <TransformComponent
                wrapperStyle={{ width: "100%", height: "100%", touchAction: "none" }}
                contentStyle={{ position: "relative", width: "100%", height: "100%" }}
              >
                <picture>
                  <source media="(max-width:767px)" srcSet={photo.mobileSrc} />
                  <Image
                    src={photo.src}
                    alt={`${title}, ${photo.label}`}
                    fill
                    sizes="100vw"
                    loading="eager"
                    unoptimized={photo.unoptimized}
                    draggable={false}
                  />
                </picture>
              </TransformComponent>
              <div className={styles.toolbar}>
                <div>{children}</div>
                <span className="sr-only" aria-live="polite">
                  {current} · {photo.label}
                </span>
                <div>
                  <button type="button" onClick={() => zoomOut(0.5, 0)} aria-label="Zoom out">
                    <Minus size={20} aria-hidden />
                  </button>
                  <button type="button" onClick={() => zoomIn(0.5, 0)} aria-label="Zoom in">
                    <Plus size={20} aria-hidden />
                  </button>
                </div>
              </div>
            </>
          )}
        </TransformWrapper>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
