import type { Product } from "../data/products.ts";
import { readSilktideMarketingConsent } from "../consent/silktide.ts";
import { metaCommerceData, metaCookie, type MetaAttribution, type MetaItem } from "./meta-shared.ts";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push?: Fbq;
  loaded?: boolean;
  version?: string;
  disablePushState?: boolean;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

let initializedPixel: string | null = null;
let lastPageView: string | null = null;
const SCRIPT_ID = "fasthaus-meta-pixel";

export function isStorefrontMetaPage(pathname: string): boolean {
  return pathname === "/" || /^\/(?:after-hours|collection(?:\/[^/]+)?|product\/[^/]+)\/?$/.test(pathname);
}

export function metaPixelId(): string | null {
  const id = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  return id && /^\d+$/.test(id) ? id : null;
}

function cookie(name: string): string | undefined {
  try {
    return document.cookie.split(";").map(part => part.trim())
      .find(part => part.startsWith(name + "="))?.slice(name.length + 1);
  } catch { return undefined; }
}

// Read the landing URL only AFTER marketing consent. The original navigation
// entry can survive a same-document route change that stripped the query.
const clickState = new WeakMap<Document, { fbc?: string; withdrawn?: boolean }>();

function captureClickId(): string | undefined {
  if (readSilktideMarketingConsent() !== "granted") return undefined;
  const prior = clickState.get(document);
  if (prior?.withdrawn) return undefined;
  const page = new URL(window.location.href);
  const cookieValue = metaCookie(cookie("_fbc"), "fbc");
  const existing = prior?.fbc ?? cookieValue;
  let click = page.searchParams.get("fbclid");
  if (!prior && !click) {
    const navigation = window.performance?.getEntriesByType?.("navigation")[0];
    if (navigation?.name) {
      const entry = new URL(navigation.name, page.origin);
      if (entry.origin === page.origin && isStorefrontMetaPage(entry.pathname))
        click = entry.searchParams.get("fbclid");
    }
  }
  if (!prior) clickState.set(document, {});
  if (!click || !/^[A-Za-z0-9_-]{1,800}$/.test(click)) return existing;
  if (existing?.endsWith("." + click)) return existing;
  const memoryFbc = "fb.1." + Date.now() + "." + click;
  clickState.set(document, { fbc: memoryFbc });
  try {
    document.cookie = "_fbc=" + memoryFbc + "; Path=/; Max-Age=7776000; SameSite=Lax" +
      (page.protocol === "https:" ? "; Secure" : "");
  } catch { /* In-app browsers may block cookie storage. Keep only in this document. */ }
  return memoryFbc;
}

function ensurePixel(products: Product[]): Fbq | null {
  const id = metaPixelId();
  if (
    !id ||
    typeof window === "undefined" ||
    !isStorefrontMetaPage(window.location.pathname) ||
    readSilktideMarketingConsent() !== "granted"
  )
    return null;

  if (!window.fbq) {
    const fbq: Fbq = Object.assign(
      (...args: unknown[]) => {
        if (fbq.callMethod) fbq.callMethod(...args);
        else fbq.queue.push(args);
      },
      { queue: [] as unknown[][], loaded: true, version: "2.0", disablePushState: true }
    );
    fbq.push = fbq;
    window.fbq = fbq;
    window._fbq = fbq;
  }
  const fbq = window.fbq;
  captureClickId();
  if (!fbq.callMethod) {
    if (!document.getElementById(SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = SCRIPT_ID;
      script.async = true;
      script.src = "https://connect.facebook.net/en_US/fbevents.js";
      // Recheck the current route and consent after the asynchronous script load.
      script.onload = () => trackMetaPageView(products);
      script.onerror = () => script.remove();
      document.head.appendChild(script);
    }
    return null;
  }
  fbq("consent", "grant");
  if (initializedPixel !== id) {
    fbq("set", "autoConfig", false, id);
    fbq("init", id);
    initializedPixel = id;
  }
  return fbq;
}

export function trackMetaPageView(products: Product[] = []): boolean {
  try {
    const fbq = ensurePixel(products);
    if (!fbq) return false;
    const page = new URL(window.location.href);
    if (lastPageView === page.href) return true;
    fbq("trackSingle", metaPixelId(), "PageView");
    lastPageView = page.href;

    // One consent check and one owner for both signals, including direct ad landings.
    // Resolve the visible variant at script load in case the visitor has navigated.
    const slug = /^\/product\/([^/]+)\/?$/.exec(page.pathname)?.[1];
    const product = slug && products.find((item) => item.slug === slug);
    if (product) {
      const variant = product.variants.find((item) => item.id === page.searchParams.get("variant"))
        ?? product.variants[0];
      if (variant?.sku && Number.isFinite(variant.price) && variant.price > 0) {
        const item = { item_id: variant.sku, price: variant.price, quantity: 1 };
        fbq("trackSingle", metaPixelId(), "ViewContent", metaCommerceData([item], item.price));
      }
    }
    return true;
  } catch {
    // A blocked advertising script must never interrupt shopping or payment.
    return false;
  }
}

// Keep the Pixel off the checkout form. The server resolves prices against the session cart.
export function trackMetaCart(added?: MetaItem[]) {
  try {
    if (typeof window === "undefined" || !metaPixelId() ||
        readSilktideMarketingConsent() !== "granted") return;
    const path = window.location.pathname;
    if (added ? !(isStorefrontMetaPage(path) || path === "/cart" || path === "/checkout")
              : path !== "/checkout") return;
    const fbc = captureClickId();
    void fetch("/api/analytics/meta/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consent: true,
        eventId: crypto.randomUUID(),
        ...(fbc ? { fbc } : {}),
        ...(added ? { added: added.map(({ item_id, quantity }) => ({ item_id, quantity })) } : {}),
      }),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // A blocked tracking request must never interrupt shopping or payment.
  }
}

export function metaCheckoutAttribution(): MetaAttribution {
  if (
    typeof window === "undefined" ||
    !metaPixelId() ||
    readSilktideMarketingConsent() !== "granted"
  )
    return { consent: false };
  const fbc = captureClickId();
  return {
    consent: true,
    fbp: metaCookie(cookie("_fbp"), "fbp"),
    fbc,
  };
}

export function suspendMetaPixel() {
  lastPageView = null;
  if (window.fbq?.callMethod) window.fbq("consent", "revoke");
}

export function revokeMetaConsent() {
  // Never resurrect the landing identifier after withdrawal in this document.
  clickState.set(document, { withdrawn: true });
  suspendMetaPixel();
  const hostname = window.location.hostname;
  const domains = [
    "",
    `; Domain=${hostname}`,
    ...(hostname.endsWith(".fasthaus.ae") ? ["; Domain=fasthaus.ae"] : []),
  ];
  for (const name of ["_fbp", "_fbc"]) {
    for (const domain of domains) {
      try { document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax${domain}`; }
      catch { /* Storage is blocked. */ }
    }
  }
}
