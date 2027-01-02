// First two shots compare power states. Coordinates are fractions of the source frame.
export type GalleryCrop = [path: string, label: string, x?: number, y?: number, height?: number];

export const selections: Record<string, GalleryCrop[]> = {
  "3-cobalt-blue": [
    ["/stack-lamp/stack-lamp-blue-off-product.png", "Studio view with light off"],
    ["/stack-lamp/stack-lamp-blue-on-product.png", "Studio view with light on"],
    ["/stack-lamp/stack-lamp-blue-lifestyle.png", "Warm light falling across a wall"],
    ["/stack-lamp/stack-lamp-blue-off-product.png", "Detail of the curved shade", 0.55, 0.36, 900],
  ],
  "3-tangerine": [
    ["/stack-lamp/stack-lamp-orange-off-product.png", "Studio view with light off"],
    ["/stack-lamp/stack-lamp-orange-on-product.png", "Studio view with light on"],
    ["/stack-lamp/stack-lamp-orange-lifestyle-1.png", "Tangerine base in a sunlit alcove", 0.46],
    ["/stack-lamp/stack-lamp-orange-lifestyle.png", "A low view of the stepped shade"],
  ],
  "3-white": [
    ["/stack-lamp/stack-lamp-white-off-product.png", "Studio view with light off"],
    ["/stack-lamp/stack-lamp-white-on-product.png", "Studio view with light on"],
    ["/stack-lamp/nasaq-marshmallow-white-full-desktop-0da2edf9.webp", "Marshmallow White on a tonal backdrop"],
    ["/stack-lamp/nasaq-marshmallow-white-shade-detail-desktop-f65f4769.webp", "Close view of the stacked curves"],
  ],
  "3-pink-weave": [
    ["/stack-lamp/nasaq-pink-weave/nasaq-pink-weave-off-native-2880x1496.webp", "Studio view with light off"],
    ["/stack-lamp/nasaq-pink-weave/nasaq-pink-weave-on-native-2880x1496.webp", "Studio view with light on"],
    ["/stack-lamp/nasaq-pink-weave/nasaq-pink-weave-lifestyle-front-hero-16x9-2560x1440.webp", "Warm glow beside framed artwork"],
    ["/stack-lamp/nasaq-pink-weave/nasaq-pink-weave-lifestyle-rim-detail-16x9-2560x1440.webp", "Woven shade and open rim from above"],
    ["/stack-lamp/nasaq-pink-weave/nasaq-pink-weave-lifestyle-three-quarter-16x9-2560x1440.webp", "Angled view of the Pink base"],
  ],
  "1-matcha": [
    ["/flute-lamp/flute-lamp-matcha-off-product.png", "Studio view with light off"],
    ["/flute-lamp/flute-lamp-matcha-on-product.png", "Studio view with light on"],
    ["/flute-lamp/flute-matcha-lifestyle-shot.png", "Matcha in daylight"],
    ["/flute-lamp/flute-matcha-lifestyle-shot-dark.png", "Light through the fluted shade"],
    ["/flute-lamp/nujaj-matcha-base-detail-desktop-3251dded.webp", "Fluting around the Matcha base"],
  ],
  "1-cherry-red": [
    ["/flute-lamp/flute-lamp-red-off-product.png", "Studio view with light off"],
    ["/flute-lamp/flute-lamp-red-on-product.png", "Studio view with light on"],
    ["/flute-lamp/nujaj-cherry-red-alcove.webp", "Cherry Red on a white shelf"],
    ["/flute-lamp/flute-red-lifestyle.png", "Ribbed red base and clear shade"],
    ["/flute-lamp/flute-red-close-up.png", "Edge of the fluted shade", 0.37],
  ],
  "1-clear": [
    ["/flute-lamp/flute-lamp-clear-off-product.png", "Studio view with light off"],
    ["/flute-lamp/flute-lamp-clear-on-product.png", "Studio view with light on"],
    ["/flute-lamp/flute-clear-lifestyle-shot-dark-1.png", "Warm light beside a bed", 0.33],
    ["/flute-lamp/flute-clear-interaction-shot-dark.png", "Lamp beside a reader"],
    ["/flute-lamp/nujaj-clear-bulb-detail.webp", "Bulb and fluted shade from above"],
  ],
  "1-smoke-grey": [
    ["/flute-lamp/nujaj-smoke-grey-full-desktop.webp", "Studio view with light off"],
    ["/flute-lamp/nujaj-smoke-grey-lit-desktop-707564c8.webp", "Studio view with light on"],
    ["/flute-lamp/nujaj-smoke-grey-rim-desktop.webp", "Rim of the Smoke Grey shade"],
    ["/flute-lamp/nujaj-smoke-grey-shade-desktop.webp", "Light on the textured shade"],
    ["/flute-lamp/nujaj-smoke-grey-base-desktop.webp", "Pattern on the base"],
  ],
  "4-cherry-red": [
    ["/pearl-lamp/pearl-lamp-red-off-product.png", "Studio view with light off"],
    ["/pearl-lamp/pearl-lamp-red-on-product.png", "Studio view with light on"],
    ["/pearl-lamp/pearl-lamp-red-lifestyle.png", "Lit lamp in a living room", 0.634],
    ["/pearl-lamp/pearl-lamp-red-off-product.png", "Junction between the shade and base", 0.54, 0.7, 870],
  ],
  "4-cobalt-blue": [
    ["/pearl-lamp/pearl-lamp-blue-off-product.png", "Studio view with light off"],
    ["/pearl-lamp/pearl-lamp-blue-on-product.png", "Studio view with light on"],
    ["/pearl-lamp/hamrah-cobalt-blue-sunset.webp", "Sunset on the shore"],
    ["/pearl-lamp/hamrah-cobalt-blue-lit-detail.webp", "The lit shade and blue base"],
  ],
  "4-olive-green": [
    ["/pearl-lamp/pearl-lamp-green-off-product.png", "Studio view with light off"],
    ["/pearl-lamp/pearl-lamp-green-on-product.png", "Studio view with light on"],
    ["/pearl-lamp/pearl-lamp-green-lifestyle.png", "Olive Green on a stack of books", 0.45],
    ["/pearl-lamp/pearl-lamp-green-off-product.png", "Ribs above the olive base", 0.45, 0.64, 900],
  ],
  "2-tangerine": [
    ["/mushroom-lamp/mushroom-lamp-orange-off-product.png", "Studio view with light off"],
    ["/mushroom-lamp/mushroom-lamp-orange-on-product.png", "Studio view with light on"],
    ["/mushroom-lamp/kasane-tangerine-full-desktop-2e73f8a8.webp", "Tangerine among fresh oranges"],
    ["/mushroom-lamp/kasane-tangerine-base-detail-desktop-fa064a94.webp", "Fluted base and shade"],
    ["/mushroom-lamp/kasane-tangerine-shade-angle.webp", "Folded shade under violet light"],
  ],
  "2-cobalt-blue": [
    ["/mushroom-lamp/mushroom-lamp-blue-off-product.png", "Studio view with light off"],
    ["/mushroom-lamp/mushroom-lamp-blue-on-product.png", "Studio view with light on"],
    ["/mushroom-lamp/mushroom-lamp-blue-on-product.png", "Light on the folded shade", 0.435, 0.37, 870],
    ["/mushroom-lamp/mushroom-lamp-blue-off-product.png", "Ribbed Cobalt Blue base", 0.5, 0.72, 800],
  ],
  "2-black": [
    ["/mushroom-lamp/mushroom-lamp-black-off-product.png", "Studio view with light off"],
    ["/mushroom-lamp/mushroom-lamp-black-on-product.png", "Studio view with light on"],
    ["/mushroom-lamp/kasane-black-reading-light.webp", "Warm reading light"],
    ["/mushroom-lamp/kasane-lamp-black-detail-shot.png", "Pleats in close-up"],
    ["/mushroom-lamp/kasane-lamp-black-interaction-shot.png", "View from above beside a reader"],
  ],
};

export const galleryPath = (id: string, index: number) => "/product-views/" + id + "-" + index + ".webp";
