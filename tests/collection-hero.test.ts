import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";
import { readdir, stat } from "node:fs/promises";
import sharp from "sharp";

test("shader snapshots cover every slide on desktop and mobile", async () => {
  const files = await readdir(new URL("../public/collection-hero/", import.meta.url));
  assert.equal(files.length, 8);
  for (const file of files) {
    const path = new URL(`../public/collection-hero/${file}`, import.meta.url);
    const metadata = await sharp(path.pathname).metadata();
    const desktop = file.endsWith("-desktop.webp");
    assert.equal(metadata.format, "webp");
    assert.equal(metadata.width, desktop ? 2858 : 698, file);
    assert.ok(metadata.height! >= (desktop ? 1260 : 1350), file);
    assert.ok((await stat(path)).size < (desktop ? 2_200_000 : 600_000), `${file} exceeds its size budget`);
  }
});

// Run against a local server with COLLECTION_HERO_TEST_URL=http://localhost:3000.
test("collection hero keeps a usable background when WebGL fails or is lost", {
  skip: !process.env.COLLECTION_HERO_TEST_URL,
}, async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    for (const failure of ["unavailable", "throws", "compile", "link", "none"] as const) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
      page.setDefaultTimeout(10_000);
      await page.addInitScript((failure) => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type, ...args) {
          if (type === "webgl") {
            if (failure === "unavailable") return null;
            if (failure === "throws") throw new Error("WebGL unavailable");
          }
          return Reflect.apply(getContext, this, [type, ...args]);
        } as typeof getContext;
        if (failure === "compile") {
          WebGLRenderingContext.prototype.getShaderParameter = () => false;
        }
        if (failure === "link") {
          WebGLRenderingContext.prototype.getProgramParameter = () => false;
        }
      }, failure);
      const errors: string[] = [];
      const snapshots: string[] = [];
      page.on("request", (request) => {
        if (request.url().includes("/collection-hero/")) snapshots.push(request.url());
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`${process.env.COLLECTION_HERO_TEST_URL}/collection`);
      const hero = page.getByRole("region", { name: "Fasthaus lamp collection" });
      await hero.getByRole("img", { name: "NASAQ lamp in COBALT BLUE" }).evaluate((image: HTMLImageElement) => image.decode());
      const canvas = hero.locator("canvas");
      await page.waitForFunction((visible) =>
        document.querySelector<HTMLCanvasElement>(".collection-hero canvas")?.style.visibility === visible,
      failure === "none" ? "visible" : "hidden");

      if (failure === "none") {
        assert.deepEqual(snapshots, [], "working WebGL must not download the fallback");
        await canvas.evaluate((canvas: HTMLCanvasElement) => {
          const extension = canvas.getContext("webgl")?.getExtension("WEBGL_lose_context");
          if (!extension) throw new Error("Context-loss simulation unavailable");
          extension.loseContext();
        });
        await page.waitForFunction(() =>
          document.querySelector<HTMLCanvasElement>(".collection-hero canvas")?.style.visibility === "hidden");
      }

      await page.waitForFunction(() => document.querySelector(".collection-hero")?.hasAttribute("data-background-fallback"));

      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        const backgrounds = new Set<string>();
        for (let index = 0; index < 4; index += 1) {
          await page.waitForFunction(() => document.querySelectorAll(".collection-hero-background").length === 1);
          const layer = hero.locator(".collection-hero-background");
          const background = await layer.evaluate((element) => getComputedStyle(element).backgroundImage);
          assert.match(background, new RegExp(`/collection-hero/.*-${width < 768 ? "mobile" : "desktop"}\\.webp`), `${failure}: fallback must use the matching snapshot`);
          assert.ok(await layer.evaluate(async (element) => {
            const url = getComputedStyle(element).backgroundImage.slice(5, -2);
            const image = new Image();
            image.src = url;
            await image.decode();
            return image.naturalWidth > 0;
          }));
          backgrounds.add(background);
          assert.equal(await canvas.evaluate((element) => element.style.visibility), "hidden");
          await page.waitForFunction(() => document.querySelectorAll(".collection-hero a").length === 1);
          assert.match(await hero.getByRole("link", { name: /^View / }).getAttribute("href") ?? "", /^\/product\//);
          await hero.focus();
          await page.keyboard.press("ArrowRight");
          await page.waitForFunction((expected) =>
            document.querySelector(".collection-hero [aria-live]")?.textContent?.includes(`slide ${expected} of 4`),
          ((index + 1) % 4) + 1);
        }
        assert.equal(backgrounds.size, 4, `${failure}: each slide needs its own palette`);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
      }
      if (failure === "unavailable") {
        await page.emulateMedia({ reducedMotion: "no-preference" });
        await page.reload();
        await page.waitForFunction(() => document.querySelector(".collection-hero")?.hasAttribute("data-background-fallback"));
        await hero.focus();
        await page.keyboard.press("ArrowRight");
        await page.waitForFunction(() => {
          const layers = [...document.querySelectorAll(".collection-hero-background")];
          return layers.length === 2 && layers.every((layer) => {
            const opacity = Number(getComputedStyle(layer).opacity);
            return opacity > 0.1 && opacity < 0.9;
          });
        });
        await page.waitForFunction(() => document.querySelectorAll(".collection-hero-background").length === 1);
        assert.equal(await hero.locator(".collection-hero-background").evaluate((layer) => getComputedStyle(layer).opacity), "1");
      }
      assert.deepEqual(errors, [], failure);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
