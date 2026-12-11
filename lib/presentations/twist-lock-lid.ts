// File metadata only. The presentation payload belongs in private Storage, never public Git.
export const PRIVATE_PRESENTATIONS_BUCKET = "private-presentations";
// Temporary public access requested by the owner; set true to restore team sign-in.
export const PRESENTATION_REQUIRES_TEAM_LOGIN = false;

export const TWIST_LOCK_PRESENTATION = {
  id: "twist-lock-lid",
  designVersion: "03",
  sourceCommit: "cc276597e01d260c01cfdb5795cfe9428ae68209",
  storagePrefix: "twist-lock-lid/v03-cc276597",
  assets: [
    {
      path: "app.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 41128,
      sha256: "e53a286795ecf4c0b168cfab8c0c7354e462fe45280eaa0c6c68a60dab9d52d3",
    },
    {
      path: "assets/clean3.glb",
      contentType: "model/gltf-binary",
      bytes: 2229284,
      sha256: "1a64828b56883653bd05a7d5fa87ac2847d9f2f5961becdd61e102a7cecfbf6f",
    },
    {
      path: "assets/k3-camera-tour.glb",
      contentType: "model/gltf-binary",
      bytes: 3413772,
      sha256: "e9006719410c7765ae892fb31794e8fe4176bb39ca92c078fbe6895c6135c520",
    },
    {
      path: "assets/k3-camera-tour.json",
      contentType: "application/json; charset=utf-8",
      bytes: 3555994,
      sha256: "0ff4b3124b1abfb0a467c3becc4d5db0b296f65e1ad16dd27a2b8fa02b8085d1",
    },
    {
      path: "assets/model-manifest.json",
      contentType: "application/json; charset=utf-8",
      bytes: 41117,
      sha256: "9b0356f9654f9a53da65872c8ce334a1046faf3566eef22fa6e4b34e172262de",
    },
    {
      path: "assets/presentation-config.json",
      contentType: "application/json; charset=utf-8",
      bytes: 1327,
      sha256: "c35c1af00c461006c893776fa9b8a17c485200667e35db6c22612de3781ec355",
    },
    {
      path: "assets/preview-assembled.webp",
      contentType: "image/webp",
      bytes: 16690,
      sha256: "74093eb7df44aed197b738971737fbdff0243d04f1e3bd12e85c77ba8ba42460",
    },
    {
      path: "assets/preview-exploded.webp",
      contentType: "image/webp",
      bytes: 17922,
      sha256: "ac677755dbb58452a7277b1f3e48d8908d90522f6572686f6bf0f005f75cb5ac",
    },
    {
      path: "assets/tour/cover.webp",
      contentType: "image/webp",
      bytes: 6704,
      sha256: "f6576c0cdf3196d4a3b9bd67fe28fbff4363f565a611dfd3b9b3abb28358376f",
    },
    {
      path: "assets/tour/lift.webp",
      contentType: "image/webp",
      bytes: 6608,
      sha256: "0b3adfc3cfdcda1435ee443227101dfdf52b2be328934d6e418424306cb1f75e",
    },
    {
      path: "assets/tour/mechanism.webp",
      contentType: "image/webp",
      bytes: 27744,
      sha256: "9fe437befb2bd2d221b404d1e232e77bc8a6c27f394fd72103e5dad64dc8ddc6",
    },
    {
      path: "assets/tour/orbit.webp",
      contentType: "image/webp",
      bytes: 6672,
      sha256: "20d9320f226e73a148a2ffbef71061089c9339cb4dc7fba670d987d93971a49b",
    },
    {
      path: "assets/tour/overview.webp",
      contentType: "image/webp",
      bytes: 5164,
      sha256: "30d36c8b229f90cc5be326034f2ee93a12def6536f1fb9f6851a0af7a8ac693e",
    },
    {
      path: "assets/tour/reassembly.webp",
      contentType: "image/webp",
      bytes: 5454,
      sha256: "385fb1cf9a3d4ba0cc4910002bb46c12c6f0ad41b2d6275db49ede2994f4352c",
    },
    {
      path: "assets/tour/seal.webp",
      contentType: "image/webp",
      bytes: 6604,
      sha256: "8cfa2e84eefad80dcb2f37db1bfd8f630b5dc3efac41aa0b25c3dcd80187f45b",
    },
    {
      path: "assets/tour/spout.webp",
      contentType: "image/webp",
      bytes: 6408,
      sha256: "315d49af302f6e73550e945b945cb9bdc54df5b783d08847f32f9414ec3d1a92",
    },
    {
      path: "assets/tour/twist.webp",
      contentType: "image/webp",
      bytes: 6798,
      sha256: "9996e6df7c3f1d05a65a47afa4a2744f7b3cc313d04d0d58d1099687ace7ee3d",
    },
    {
      path: "camera-tour.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 5609,
      sha256: "74cae47d153078b443205edb3eb43561b1819601f0530ec8c98aa57487ccdabe",
    },
    {
      path: "index.html",
      contentType: "text/html; charset=utf-8",
      bytes: 7883,
      sha256: "4d685546af85b4eea4c8371f9505b81907d74e4352af0822679abe08336eab29",
    },
    {
      path: "presentation.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 3406,
      sha256: "91451dad91dde8c664232a9622a3045fa7fdcfd4d15e1b5eda68b654456df300",
    },
    {
      path: "styles.css",
      contentType: "text/css; charset=utf-8",
      bytes: 17823,
      sha256: "91fdf083f914128bf2013e5ac62d2fc958ffa19042c79fb5f1ed76c8c8b2c8fd",
    },
    {
      path: "vendor/three/LICENSE",
      contentType: "text/plain; charset=utf-8",
      bytes: 1081,
      sha256: "8b378ebe60e2fe500158cb0ac71cb5e8b7d92953c2abcc63a0eb90499653b5bc",
    },
    {
      path: "vendor/three/build/three.core.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 1474799,
      sha256: "613e370f76638fdef83926642bf256dc9615684922de1ce1f63a8583e5d78578",
    },
    {
      path: "vendor/three/build/three.module.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 658900,
      sha256: "104f56145899722094556490d787aae0617cc2fc3382f31df02d724ea1aee341",
    },
    {
      path: "vendor/three/examples/jsm/controls/OrbitControls.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 40918,
      sha256: "e7fca2fe9e7670a828af9b28084669a5909445b7f36f1f26cee9bf8f2961c32c",
    },
    {
      path: "vendor/three/examples/jsm/environments/RoomEnvironment.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 4960,
      sha256: "55f466192cc84298755a424c5e040345006b2ee1455589b3b54126c2ea4123f4",
    },
    {
      path: "vendor/three/examples/jsm/loaders/GLTFLoader.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 119861,
      sha256: "532ac726e120039acbcd6cf54328c57acbf7b438176afaa6951257126d11bff1",
    },
    {
      path: "vendor/three/examples/jsm/utils/BufferGeometryUtils.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 39153,
      sha256: "7bda2a8ba836b2bcf67cb938d4b9e1bb5d1b1bc616817103ed858c0b58296ce7",
    },
    {
      path: "vendor/three/examples/jsm/utils/SkeletonUtils.js",
      contentType: "text/javascript; charset=utf-8",
      bytes: 11535,
      sha256: "b1632a703206c3d830de9fcbe515696770d04b71a15ee6b50afa6d2c3298c86f",
    },
    {
      path: "vendor/three/package.json",
      contentType: "application/json; charset=utf-8",
      bytes: 3818,
      sha256: "87f2c99a8718e5fdd6f5e51427fde52c6075f2f698ddf8f7b4e162882df93940",
    },
  ],
} as const;

export type PresentationAsset = {
  path: string;
  contentType: string;
  bytes: number;
  sha256: string;
};

export function resolvePresentationAsset(
  segments: readonly string[],
  assets: readonly PresentationAsset[] = TWIST_LOCK_PRESENTATION.assets
) {
  if (
    !segments.length ||
    segments.some(
      (segment) => !segment || segment === "." || segment === ".." || /[\\/%\x00]/.test(segment)
    )
  )
    return null;
  return assets.find((asset) => asset.path === segments.join("/")) ?? null;
}
