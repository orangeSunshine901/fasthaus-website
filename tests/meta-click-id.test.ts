import assert from "node:assert/strict";
import test from "node:test";

test("delayed consent recovers the landing click for cart and checkout when cookies are blocked", async (t) => {
  const original = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const globals = Object.getOwnPropertyDescriptors(globalThis);
  t.after(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
    else process.env.NEXT_PUBLIC_META_PIXEL_ID = original;
    for (const key of ["window", "document", "fetch"]) {
      if (globals[key]) Object.defineProperty(globalThis, key, globals[key]);
      else Reflect.deleteProperty(globalThis, key);
    }
  });
  process.env.NEXT_PUBLIC_META_PIXEL_ID = "12345";
  const requests: Record<string, unknown>[] = [];
  let choice: boolean | null = null;
  let reads = 0;
  const browser = {
    location: new URL("https://www.fasthaus.ae/checkout"),
    silktideConsentManager: { getInstance: () => ({ getConsentChoice: () => choice }) },
    performance: {
      getEntriesByType: () => {
        reads++;
        return [
          {
            name: "https://www.fasthaus.ae/product/nasaq-lamp?variant=3-pink-weave&fbclid=Actual_Click-1",
          },
        ];
      },
    },
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: browser });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      get cookie() {
        throw Error("blocked");
      },
      set cookie(_value: string) {
        throw Error("blocked");
      },
    },
  });
  globalThis.fetch = async (_url, init) => {
    requests.push(JSON.parse(String(init?.body)));
    return new Response(null, { status: 204 });
  };
  const { trackMetaCart, metaCheckoutAttribution, revokeMetaConsent } =
    await import("../lib/analytics/meta-client.ts");
  trackMetaCart();
  assert.deepEqual(metaCheckoutAttribution(), { consent: false });
  assert.equal(reads, 0);
  assert.equal(requests.length, 0);
  choice = true;
  trackMetaCart();
  const originalClick = metaCheckoutAttribution().fbc;
  assert.match(originalClick!, /^fb\.1\.\d{13}\.Actual_Click-1$/);
  assert.equal(requests[0].fbc, originalClick);
  assert.equal(reads, 1);
  browser.location = new URL("https://www.fasthaus.ae/product/nasaq-lamp?fbclid=New_click");
  trackMetaCart([{ item_id: "SKU", quantity: 1, price: 1 }]);
  assert.match(String(requests[1].fbc), /\.New_click$/);
  assert.equal(metaCheckoutAttribution().fbc, requests[1].fbc);
  choice = false;
  revokeMetaConsent();
  trackMetaCart();
  assert.equal(requests.length, 2);
  choice = true;
  assert.equal(metaCheckoutAttribution().fbc, undefined);
});
