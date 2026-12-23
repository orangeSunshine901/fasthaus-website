import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { collectionPhoto } from "../lib/data/collection-photos.ts";
import { PRODUCTS, getCollectionProducts } from "../lib/data/products.ts";

const cards = getCollectionProducts(PRODUCTS);

test("the six cards cover every shop finish exactly once and retain the actual variant", () => {
  assert.deepEqual(
    cards.map((p) => p.variants[0].id),
    ["3-cobalt-blue", "1-matcha", "3-pink-weave", "1-smoke-grey", "4-cherry-red", "2-tangerine"]
  );
  const variants = cards.flatMap((card) => card.variants);
  assert.equal(new Set(variants.map((variant) => variant.id)).size, variants.length);
  for (const product of PRODUCTS) {
    for (const variant of product.variants) {
      const card = cards.find((item) => item.variants.includes(variant));
      assert.equal(card?.slug, product.slug, variant.id);
    }
  }
});

test("light switch has two distinct, decodable photographs per finish", async () => {
  const sources = new Set<string>();
  for (const card of cards) {
    for (const variant of card.variants) {
      const photos = [];
      for (const lit of [false, true]) {
        const source = collectionPhoto(variant, lit);
        assert(!sources.has(source), variant.id + " reused " + source);
        sources.add(source);
        const bytes = await readFile(new URL("../public" + source, import.meta.url));
        const image = sharp(bytes);
        const { width, height } = await image.metadata();
        assert(width >= 780 && height >= 780, source);
        photos.push(await image.resize(40, 40).raw().toBuffer());
      }
      assert.notDeepEqual(photos[0], photos[1], variant.id);
    }
  }
});

test("uploaded gallery overrides are preserved in both light settings", () => {
  const sample = cards[0].variants[0];
  const on = "https://assets.example/on.webp";
  const off = "https://assets.example/off.webp";
  const featuredImages = { lightOff: off, lightOn: on };
  const updated = { ...sample, featuredImages, collectionImage: off };
  assert.equal(collectionPhoto(updated, false), off);
  assert.equal(collectionPhoto(updated, true), on);
});
