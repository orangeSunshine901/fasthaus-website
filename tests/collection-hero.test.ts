import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright";

// Run against a local server with COLLECTION_HERO_TEST_URL=http://localhost:3000.
test("collection hero keeps a usable background when WebGL fails or is lost", {
  skip: !process.env.COLLECTION_HERO_TEST_URL,
}, async () => {
  const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    for (const failure of ["unavailable", "throws", "compile", "link", "none"] as const) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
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
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(`${process.env.COLLECTION_HERO_TEST_URL}/collection`);
      const hero = page.getByRole("region", { name: "Fasthaus lamp collection" });
      await hero.getByRole("img", { name: "NASAQ lamp in COBALT BLUE" }).evaluate((image: HTMLImageElement) => image.decode());
      const canvas = hero.locator("canvas");
      await page.waitForFunction((visible) =>
        document.querySelector<HTMLCanvasElement>(".collection-hero canvas")?.style.visibility === visible,
      failure === "none" ? "visible" : "hidden");

      if (failure === "none") {
        await canvas.evaluate((canvas: HTMLCanvasElement) => {
          const extension = canvas.getContext("webgl")?.getExtension("WEBGL_lose_context");
          if (!extension) throw new Error("Context-loss simulation unavailable");
          extension.loseContext();
        });
        await page.waitForFunction(() =>
          document.querySelector<HTMLCanvasElement>(".collection-hero canvas")?.style.visibility === "hidden");
      }

      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        const backgrounds = new Set<string>();
        for (let index = 0; index < 4; index += 1) {
          const background = await hero.evaluate((element) => getComputedStyle(element).backgroundImage);
          assert.match(background, /^linear-gradient/, `${failure}: fallback must be painted`);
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
      assert.deepEqual(errors, [], failure);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
