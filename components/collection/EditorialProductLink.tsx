"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents, collectionLayout } from "@/lib/analytics/events";

type Props = {
  source: "home_launch" | "collection_hero" | "collection_lifestyle";
  productId: string;
  name: string;
  slug: string;
  variantId: string;
  colour: string;
  position?: number;
  className: string;
  label?: string;
  children: ReactNode;
};

export default function EditorialProductLink({
  source, productId, name, slug, variantId, colour, position, className, label, children,
}: Props) {
  const destination = `/product/${slug}?variant=${encodeURIComponent(variantId)}`;
  return (
    <Link
      href={destination}
      prefetch={false}
      className={className}
      aria-label={label}
      onClick={() =>
        capture(analyticsEvents.productLinkClicked, {
          source,
          ...(source !== "home_launch" && { layout: collectionLayout }),
          product_id: productId,
          product_name: name,
          variant_id: variantId,
          variant_color: colour,
          position,
          destination,
        })
      }
    >
      {children}
    </Link>
  );
}
