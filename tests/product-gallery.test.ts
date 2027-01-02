import { strict as assert } from "node:assert";
import { test } from "node:test";
import { PRODUCTS } from "../lib/data/products.ts";
import { getMobileGallerySource } from "../lib/data/mobile-gallery.ts";
import { getProductGallery } from "../lib/data/product-gallery.ts";

const finishes = PRODUCTS.flatMap((product) => product.variants);

test("each product page keeps the published gallery sources and order at both breakpoints", () => {
  for (const variant of finishes) {
    const views = getProductGallery(variant);
    assert.deepEqual(
      views.map((v) => v.src),
      variant.images.map((i) => i.src)
    );
    assert.deepEqual(
      views.map((v) => v.mobileSrc),
      variant.images.map((i) => getMobileGallerySource(i.mobileSrc ?? i.src))
    );
    const pair = views.filter((v) => v.light);
    assert.deepEqual(
      pair.map((v) => v.light),
      ["off", "on"],
      variant.id
    );
    assert.equal(views[pair[0].switchTo!], pair[1]);
    assert.equal(views[pair[1].switchTo!], pair[0]);
  }
});

test("the light switch follows the matching photos even after gallery reordering", () => {
  const blue = finishes.find((v) => v.id === "3-cobalt-blue")!;
  const white = finishes.find((v) => v.id === "3-white")!;
  assert.deepEqual(
    getProductGallery(white).map((p) => p.switchTo),
    [undefined, undefined, undefined, undefined, 5, 4]
  );
  const [off, on, room] = blue.images;
  assert.deepEqual(
    getProductGallery({ ...blue, images: [on, room, off] }).map((p) => p.switchTo),
    [2, undefined, 0]
  );
  const edited = getProductGallery({
    ...blue,
    images: [{ ...off, src: "/custom.webp" }, on, room],
  });
  assert.equal(edited[0].src, "/custom.webp");
  assert.ok(edited.every((p) => p.light === undefined && p.switchTo === undefined));
  assert.equal(getProductGallery({ ...blue, images: [room] }).length, 1);
});
