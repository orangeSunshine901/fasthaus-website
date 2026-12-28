"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import { useMarketingConsent } from "@/lib/consent/use-marketing-consent";
import { trackMetaCart } from "@/lib/analytics/meta-client";
import { useAnalyticsConsent } from "@/providers/AnalyticsConsentContext";
import { cartEcommerceItems, pushEcommerceEventWhenConsentReady } from "@/lib/analytics/ecommerce";
import { useCartStore } from "@/lib/store/cart";
import CartDrawer from "@/components/cart/CartDrawer";

export default function CartProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const consent = useAnalyticsConsent();
  const recordedCheckout = useRef(false);
  const beganCheckout = useRef(false);
  const checkoutCartReady = useCartStore((state) =>
    state.loaded && state.pending.length === 0 && state.items.length > 0
  );
  const hydrate = useCartStore((state) => state.hydrate);
  useEffect(() => { void hydrate(); }, [hydrate]);
  // Keep the trackers outside PageTransition. A click, a quantity change and
  // a discount update are not separate visits to checkout.
  useEffect(() => {
    if (pathname !== "/checkout") {
      recordedCheckout.current = false;
      return;
    }
    if (consent !== "granted" || !checkoutCartReady || recordedCheckout.current) return;
    const cart = useCartStore.getState();
    recordedCheckout.current = true;
    capture(analyticsEvents.checkoutStarted, {
      item_count: cart.itemCount(),
      cart_value: cart.total(),
      currency: "AED",
    });
  }, [pathname, consent, checkoutCartReady]);

  const marketing = useMarketingConsent();
  const metaCheckout = useRef(false);
  useEffect(() => {
    if (pathname !== "/checkout") {
      metaCheckout.current = false;
      return;
    }
    if (marketing !== "granted" || !checkoutCartReady || metaCheckout.current) return;
    metaCheckout.current = true;
    trackMetaCart();
  }, [pathname, marketing, checkoutCartReady]);

  // GTM has its own consent handling and must not depend on PostHog consent.
  useEffect(() => {
    if (pathname !== "/checkout") {
      beganCheckout.current = false;
      return;
    }
    if (!checkoutCartReady || beganCheckout.current) return;
    return pushEcommerceEventWhenConsentReady("begin_checkout", () => {
      beganCheckout.current = true;
      return cartEcommerceItems(useCartStore.getState().items);
    });
  }, [pathname, checkoutCartReady]);

  return (
    <>
      {children}
      <CartDrawer />
    </>
  );
}
