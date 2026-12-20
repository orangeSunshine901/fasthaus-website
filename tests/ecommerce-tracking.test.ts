import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { transformSync } from "esbuild";
import * as ecommerce from "../lib/analytics/ecommerce.ts";
import { analyticsEvents } from "../lib/analytics/events.ts";
import { PRODUCTS } from "../lib/data/products.ts";
import { useCartStore } from "../lib/store/cart.ts";

const lamp = PRODUCTS.find((product) => product.slug === "nasaq-lamp")!;
const blue = lamp.variants.find((v) => v.id === "3-cobalt-blue")!;
const pink = lamp.variants.find((v) => v.id === "3-pink-weave")!;
const item = {
  id: blue.id, productId: lamp.id, productName: lamp.name, productSlug: lamp.slug,
  variantColor: blue.color, price: blue.price, quantity: 1, image: "",
};

test("only a successful increase in cart quantity sends add_to_cart with the correct SKU", async (t) => {
  const before = useCartStore.getState();
  t.after(() => useCartStore.setState(before, true));
  useCartStore.setState({ items: [], pending: [], loaded: true });
  const { dataLayer } = fakeBrowser(t);
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async () => Response.json({ error: { message: "Unavailable" } }, { status: 409 });
  assert.equal(await useCartStore.getState().addItem(item), false);
  assert.equal(dataLayer.length, 0);
  globalThis.fetch = async () => Response.json({
    cartId: "test-cart", itemId: "test-item", variantId: blue.id, quantity: 1,
  });
  assert.equal(await useCartStore.getState().addItem(item), true);
  // A second request at the stock limit returns the same quantity.
  await useCartStore.getState().addItem(item);
  assert.deepEqual(dataLayer, [{ ecommerce: null }, {
    event: "add_to_cart",
    ecommerce: { currency: "AED", value: blue.price, items: [{
      item_id: blue.sku, item_name: lamp.name, item_variant: blue.color, price: blue.price, quantity: 1,
    }] },
  }]);
});

function fakeBrowser(t: TestContext) {
  const storage = new Map<string, string>();
  const browser = {
    dataLayer: [] as { event?: string; ecommerce?: Record<string, unknown> | null }[],
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
  };
  Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
  t.after(() => { Reflect.deleteProperty(globalThis, "window"); });
  return browser;
}

// Run the component's effects against a local cart and data layer. Replay effects
// even when dependencies are unchanged to exercise the per-visit guards.
function component(t: TestContext, path: string) {
  const browser = fakeBrowser(t);
  browser.dataLayer.push({ event: "stcm_consent_update" });
  const calls: { event: string; props: Record<string, unknown> }[] = [];
  const state = { consent: "unknown", path: "/checkout" };
  const cart = {
    pending: [] as string[], loaded: true, items: [item], hydrate: () => {},
    itemCount: () => 1, total: () => blue.price,
  };
  let cursor = 0;
  const refs: { current: unknown }[] = [];
  const imports: Record<string, unknown> = {
    react: {
      useEffect: (effect: () => unknown) => effect(),
      useRef: (current: unknown) => refs[cursor++] ??= { current },
      useState: (value: unknown) => [value, () => {}],
    },
    "react/jsx-runtime": { jsx: () => null, jsxs: () => null },
    "next/navigation": {
      usePathname: () => state.path, useSearchParams: () => new URLSearchParams(), useRouter: () => ({}),
    },
    "@/providers/AnalyticsConsentContext": { useAnalyticsConsent: () => state.consent },
    "@/lib/analytics/client": {
      capture: (event: string, props: Record<string, unknown>) => calls.push({ event, props }),
    },
    "@/lib/analytics/events": { analyticsEvents },
    "@/lib/analytics/mobile-collection-layout": { hasMobileCollectionExposureInSession: () => false },
    "@/lib/store/cart": {
      useCartStore: Object.assign((select: (s: typeof cart) => unknown) => select(cart), { getState: () => cart }),
    },
    "@/lib/analytics/ecommerce": ecommerce,
  };
  const { code } = transformSync(readFileSync(new URL("../" + path, import.meta.url), "utf8"), {
    loader: "tsx", format: "cjs", jsx: "automatic", target: "es2022",
  });
  const mod = { exports: {} as { default: (props: object) => void } };
  vm.runInNewContext(code, {
    window: browser, module: mod, exports: mod.exports, require: (id: string) => imports[id] ?? {},
  });
  return {
    calls, state, cart, dataLayer: browser.dataLayer,
    render(props = {}) { cursor = 0; mod.exports.default(props); },
    remount() { refs.length = 0; },
  };
}

test("direct visits wait for consent and measure the selected variant once", (t) => {
  const { state, calls, render } = component(t, "app/product/[slug]/PDPClient.tsx");
  const props = { product: lamp, initialVariantId: pink.id };
  render(props);
  state.consent = "denied";
  render(props);
  assert.equal(calls.length, 0);
  state.consent = "granted";
  render(props);
  render({ ...props, initialVariantId: blue.id });
  assert.deepEqual(calls.map((c) => c.event), ["product_viewed"]);
  assert.equal(calls[0].props.variant_id, pink.id);
  assert.equal(calls[0].props.price, pink.price);
});

test("checkout waits for a settled cart, counts edits once and counts a new entry again", (t) => {
  const { state, cart, calls, dataLayer, render } = component(t, "components/cart/CartProvider.tsx");
  cart.pending = [blue.id];
  render();
  assert.equal(dataLayer.length, 1);
  cart.pending = [];
  render();
  assert.equal(calls.length, 0);
  state.consent = "granted";
  render();
  cart.pending = ["quantity:" + blue.id];
  render();
  cart.pending = [];
  render();
  assert.equal(calls.length, 1);
  state.path = "/cart";
  render();
  state.path = "/checkout";
  render();
  assert.deepEqual(calls.map((c) => c.event), ["checkout_started", "checkout_started"]);
  assert.deepEqual(dataLayer.filter((e) => e.event === "begin_checkout").map((e) => e.ecommerce?.value),
    [blue.price, blue.price]);
});

test("one order uses a stable purchase ID and a single GTM purchase across remounts", (t) => {
  const { state, calls, dataLayer, render, remount } = component(t, "components/analytics/PurchaseCompleted.tsx");
  const order = {
    orderId: "test-order", value: blue.price, revenue: blue.price, shipping: 0, discount: 0, itemCount: 1,
    items: [{ id: blue.id, item_id: blue.sku, item_name: lamp.name, item_variant: blue.color,
      price: blue.price, quantity: 1 }],
  };
  render(order);
  assert.equal(calls.length, 0);
  state.consent = "granted";
  render(order);
  render(order);
  assert.equal(calls.length, 1);
  remount();
  render(order);
  const purchases = dataLayer.filter((e) => e.event === "purchase");
  assert.equal(purchases.length, 1);
  assert.equal(purchases[0].ecommerce?.transaction_id, order.orderId);
  assert.equal(purchases[0].ecommerce?.value, order.value);
  assert.deepEqual(calls.map((c) => c.props.$insert_id), ["purchase:test-order", "purchase:test-order"]);
});
