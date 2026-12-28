import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { transformSync } from "esbuild";
import * as ecommerce from "../lib/analytics/ecommerce.ts";
import { analyticsEvents, collectionLayout } from "../lib/analytics/events.ts";
import { PRODUCTS, getVariantImage } from "../lib/data/products.ts";
import { collectionPhoto } from "../lib/data/collection-photos.ts";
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
  assert.equal(await useCartStore.getState().addItem(item), false);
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
  const state = { consent: "unknown", marketing: "unknown", path: "/checkout" };
  const meta: unknown[][] = [];
  const cart = {
    pending: [] as string[], loaded: true, items: [item], hydrate: () => {},
    itemCount: () => 1, total: () => blue.price,
    openDrawer: () => {}, addItem: async () => true,
  };
  const controls = new Map<string, () => void | Promise<void>>();
  function jsx(_type: unknown, props: { "aria-label"?: string; onClick?: () => void }) {
    if (props.onClick && props["aria-label"]) controls.set(props["aria-label"], props.onClick);
    return null;
  }
  let cursor = 0;
  const refs: { current: unknown }[] = [];
  const imports: Record<string, unknown> = {
    react: {
      useEffect: (effect: () => unknown) => effect(),
      useLayoutEffect: () => {},
      useRef: (current: unknown) => refs[cursor++] ??= { current },
      useState: (value: unknown) => [value, () => {}],
    },
    "react/jsx-runtime": { jsx, jsxs: jsx },
    "@/lib/data/products": { getVariantImage },
    "@/lib/data/collection-photos": { collectionPhoto },
    "next/navigation": {
      usePathname: () => state.path, useSearchParams: () => new URLSearchParams(), useRouter: () => ({}),
    },
    "@/lib/consent/use-marketing-consent": { useMarketingConsent: () => state.marketing },
    "@/lib/analytics/meta-client": {
      trackMetaCart: () => meta.push(["InitiateCheckout"]),
      trackMetaProduct: (sku: string, price: number) => meta.push(["ViewContent", sku, price]),
    },
    "@/providers/AnalyticsConsentContext": { useAnalyticsConsent: () => state.consent },
    "@/lib/analytics/client": {
      capture: (event: string, props: Record<string, unknown>) => calls.push({ event, props }),
    },
    "@/lib/analytics/events": { analyticsEvents, collectionLayout },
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
    calls, state, cart, meta, dataLayer: browser.dataLayer,
    render(props = {}) { cursor = 0; controls.clear(); mod.exports.default(props); },
    click(label: string) {
      const handler = controls.get(label);
      assert(handler, label);
      return handler();
    },
    remount() { refs.length = 0; },
  };
}

test("the lights switch records a deliberate change, never the initial state", (t) => {
  const { calls, render, click } = component(t, "components/collection/CollectionExperience.tsx");
  render({ products: [lamp], title: "Table lamps" });
  assert.equal(calls.length, 0);
  click("Collection lights");
  assert.deepEqual(calls.map((c) => c.event), ["collection_light_changed"]);
  assert.equal(calls[0].props.lights_on, true);
  assert.equal(calls[0].props.product_count, 1);
});

test("collection actions keep the selected finish and light state, skipping unchanged selections and failed adds", async (t) => {
  const { calls, cart, render, click } = component(t, "components/product/ProductCard.tsx");
  const props = { product: lamp, position: 1, lit: true, onSelect: () => {}, onOpen: () => {} };
  render(props);
  click("View NASAQ in Cobalt Blue");
  assert.equal(calls.length, 0);
  click("View NASAQ in Tangerine");
  cart.addItem = async () => false;
  render({ ...props, selectedId: "3-tangerine" });
  click("View lamp details for NASAQ in Tangerine");
  await click("Add NASAQ in Tangerine to cart");
  assert.equal(calls.length, 2);
  cart.addItem = async () => true;
  render({ ...props, selectedId: "3-tangerine" });
  await click("Add NASAQ in Tangerine to cart");
  assert.deepEqual(calls.map((c) => c.event), [
    "product_option_selected", "product_link_clicked", "product_added_to_cart",
  ]);
  assert.deepEqual(calls.map((c) => c.props.source), [
    "collection_grid", "card_cta", "collection_quick_add",
  ]);
  assert.equal(calls[0].props.option_value, "Tangerine");
  assert.equal(calls[1].props.destination, "/product/nasaq-lamp?variant=3-tangerine");
  for (const { props } of calls) {
    assert.equal(props.variant_id, "3-tangerine");
    assert.equal(props.variant_color, "Tangerine");
    assert.equal(props.lights_on, true);
    assert.equal(props.layout, "light-switch");
  }
});

test("homepage and collection film clicks have distinct sources for the same finish", (t) => {
  const { calls, render, click } = component(t, "components/collection/EditorialProductLink.tsx");
  for (const source of ["home_launch", "collection_hero"]) {
    render({ source, productId: "1", name: "NUJĀJ", colour: "Smoke Grey",
      slug: "nujaj-desk-lamp", variantId: "1-smoke-grey", label: "View lamp" });
    click("View lamp");
  }
  assert.deepEqual(calls.map((c) => c.props.source), ["home_launch", "collection_hero"]);
  assert.equal(calls[0].props.layout, undefined);
  assert.equal(calls[1].props.layout, "light-switch");
  for (const { event, props } of calls) {
    assert.equal(event, "product_link_clicked");
    assert.equal(props.destination, "/product/nujaj-desk-lamp?variant=1-smoke-grey");
  }
});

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

test("marketing consent is independent and only measures the visible product and settled checkout", (t) => {
  const pdp = component(t, "app/product/[slug]/PDPClient.tsx");
  const props = { product: lamp, initialVariantId: pink.id };
  pdp.state.consent = "granted";
  pdp.render(props);
  pdp.state.marketing = "denied";
  pdp.render(props);
  assert.deepEqual(pdp.meta, []);
  pdp.state.marketing = "granted";
  pdp.render(props);
  pdp.render(props);
  pdp.render({ ...props, initialVariantId: blue.id });
  assert.deepEqual(pdp.meta, [["ViewContent", pink.sku, pink.price], ["ViewContent", blue.sku, blue.price]]);
  const checkout = component(t, "components/cart/CartProvider.tsx");
  checkout.render();
  checkout.state.marketing = "granted";
  checkout.cart.pending = [pink.id];
  checkout.render();
  assert.deepEqual(checkout.meta, []);
  checkout.cart.pending = [];
  checkout.render();
  checkout.render();
  checkout.cart.pending = ["quantity:" + pink.id];
  checkout.render();
  checkout.cart.pending = [];
  checkout.render();
  assert.deepEqual(checkout.meta, [["InitiateCheckout"]]);
  checkout.state.path = "/cart";
  checkout.render();
  checkout.state.path = "/checkout";
  checkout.render();
  assert.deepEqual(checkout.meta, [["InitiateCheckout"], ["InitiateCheckout"]]);
  assert.deepEqual(checkout.calls, []);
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
