import { strict as assert } from "node:assert";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { PRODUCTS } from "../lib/data/products.ts";
import { selections } from "../lib/data/gallery-crops.ts";
import { getProductGallery } from "../lib/data/product-gallery.ts";

test("every finish starts with its own studio pair and uses only its own photos", () => {
  for (const product of PRODUCTS) {
    for (const variant of product.variants) {
      const photos = getProductGallery(variant);
      const choices = selections[variant.id];
      assert.deepEqual(photos.slice(0, 2).map((p) => p.light), ["off", "on"]);
      assert.equal(photos.length, choices.length);
      assert.equal(new Set(photos.map((photo) => photo.src)).size, photos.length);
      for (const [source] of choices) {
        assert.ok(variant.images.some((image) => image.src === source), variant.id);
        assert.ok(existsSync("public" + source), source);
      }
    }
  }
});

test("the CMS can replace or reorder a gallery without a stale light switch", () => {
  const variant = PRODUCTS[0].variants[0];
  const reordered = [variant.images[2], variant.images[0]];
  const photos = getProductGallery({ ...variant, mainImage: reordered[0].src, images: reordered });
  assert.deepEqual(photos.map((p) => p.src), reordered.map((image) => image.src));
  assert.ok(photos.every((photo) => !photo.light));
});
