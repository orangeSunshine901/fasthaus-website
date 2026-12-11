import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";
import vm from "node:vm";
import {
  PRESENTATION_REQUIRES_TEAM_LOGIN,
  TWIST_LOCK_PRESENTATION,
} from "../lib/presentations/twist-lock-lid.ts";

const bundle = process.env.PRESENTATION_BUNDLE_DIR;
const json = async (name: string) => JSON.parse(await readFile(path.join(bundle!, name), "utf8"));

test("the comparison release permits password-free access and allowlists both designs", () => {
  assert.equal(PRESENTATION_REQUIRES_TEAM_LOGIN, false);
  assert.match(TWIST_LOCK_PRESENTATION.storagePrefix, /\/comparison-[a-f0-9]{12}$/);
  for (const file of ["original.html", "design03.html", "comparison.js", "assets/original.glb", "assets/original-camera-tour.json", "assets/comparison-map.json"]) {
    assert.ok(TWIST_LOCK_PRESENTATION.assets.some(asset => asset.path === file), file);
  }
});

test("private bundle preserves units, source geometry and real counterpart mappings", { skip: !bundle }, async () => {
  for (const asset of TWIST_LOCK_PRESENTATION.assets) {
    const bytes = await readFile(path.join(bundle!, asset.path));
    assert.equal(bytes.length, asset.bytes, asset.path);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.path);
  }
  const original = await json("assets/original-manifest.json");
  const modern = await json("assets/model-manifest.json");
  const map = await json("assets/comparison-map.json");
  assert.equal(original.source.collection, "Current Version");
  assert.equal(original.source.frame, 460);
  for (const manifest of [original, modern]) {
    assert.equal(manifest.coordinateSystem.units, "metres");
    assert.equal(manifest.coordinateSystem.upAxis, "+Y");
    assert.ok(Math.abs(manifest.source.unitScaleMetres - 0.001) < 1e-9);
    assert.ok(manifest.bounds.size[0] > 0.07 && manifest.bounds.size[0] < 0.08);
    const bytes = await readFile(path.join(bundle!, "assets", manifest.model));
    const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
    const names = gltf.nodes.filter((node: { mesh?: number }) => node.mesh !== undefined).map((node: { name: string }) => node.name).sort();
    assert.deepEqual(names, manifest.objects.map((item: { name: string }) => item.name).sort());
  }
  for (const [id, manifest] of [["original", original], ["modern", modern]] as const) {
    const names = new Set(manifest.objects.map((item: { name: string }) => item.name));
    for (const group of map.groups) for (const name of group[id].names) assert.ok(names.has(name), name);
    for (const pair of map.pairs) if (pair[id]) assert.ok(names.has(pair[id]), pair[id]);
  }
  assert.equal(original.objects.find((o: { name: string }) => o.name === "Shell_DrinkDuct").group, "shell");
  assert.equal(map.groups.find((g: { id: string }) => g.id === "retaining").modern.names.length, 0);
  const tour = await json("assets/original-camera-tour.json");
  assert.equal(tour.frameStart, 1);
  assert.equal(tour.frameEnd, 460);
  assert.equal(tour.tracks.length, original.objects.length);
  for (const track of tour.tracks) assert.equal(track.position.length, 460);
});

class Element {
  dataset: Record<string, string> = {};
  attributes: Record<string, string> = {};
  children: Element[] = [];
  textContent = "";
  value = "";
  checked = true;
  hidden = false;
  src = "";
  style = { height: "" };
  classList = { toggle() {} };
  handlers = new Map<string, (event: { target: Element }) => void>();
  sent: Record<string, unknown>[] = [];
  contentWindow = { postMessage: (message: Record<string, unknown>) => this.sent.push(message) };
  setAttribute(name: string, value: string) { this.attributes[name] = value; }
  addEventListener(name: string, handler: (event: { target: Element }) => void) { this.handlers.set(name, handler); }
  replaceChildren() { this.children = []; }
  append(child: Element) { this.children.push(child); }
}

test("comparison controller links cameras only when enabled and replays pending selections", { skip: !bundle }, async () => {
  const elements = new Map<string, Element>();
  const get = (id: string) => {
    if (!elements.has(id)) elements.set(id, new Element());
    return elements.get(id)!;
  };
  const modes = ["original", "modern", "compare"].map(mode => { const e = new Element(); e.dataset.mode = mode; return e; });
  const views = ["assembled", "exploded", "inside"].map(view => { const e = new Element(); e.dataset.view = view; return e; });
  const handlers = new Map<string, (event: { origin: string; source: unknown; data: Record<string, unknown> }) => void>();
  const win = { lidCompare: null as null | { state: { selection: string | null }; setMode(mode: string): void; selectGroup(id: string): void }, addEventListener: (name: string, handler: (event: { origin: string; source: unknown; data: Record<string, unknown> }) => void) => handlers.set(name, handler) };
  const document = { getElementById: get, createElement: () => new Element(), querySelectorAll: (selector: string) => selector === "[data-mode]" ? modes : selector === "[data-view]" ? views : get("functional-list").children };
  const code = await readFile(path.join(bundle!, "comparison.js"), "utf8");
  await vm.runInNewContext("(async()=>{" + code + "})()", { document, window: win, location: { origin: "https://preview.test" }, fetch: async (url: string) => ({ ok: true, json: () => json(url.replace(/^\.\//, "")) }) });
  const controller = win.lidCompare;
  assert.ok(controller);
  const dispatch = (id: string, data: Record<string, unknown>, origin = "https://preview.test") => handlers.get("message")!({ origin, source: get(id).contentWindow, data: { type: "lid:event", ...data } });
  dispatch("original", { kind: "ready" });
  controller.setMode("compare");
  controller.selectGroup("drink");
  dispatch("modern", { kind: "ready" });
  assert.ok(get("modern").sent.some(message => message.action === "select" && JSON.stringify(message.names).includes("K3_SpoutTube")));
  const camera = { position: [3, 2, 4], target: [0, 0, 0], fov: 35 };
  const count = () => get("modern").sent.filter(message => message.action === "camera").length;
  const before = count();
  dispatch("original", { kind: "camera", camera }, "https://untrusted.test");
  assert.equal(count(), before);
  dispatch("original", { kind: "camera", camera });
  assert.equal(count(), before + 1);
  get("linked").checked = false;
  get("linked").handlers.get("change")!({ target: get("linked") });
  dispatch("original", { kind: "camera", camera });
  assert.equal(count(), before + 1);
  dispatch("original", { kind: "selection", names: [], label: "No selection" });
  assert.equal(controller.state.selection, null);
  assert.ok(get("functional-list").children.every(element => element.attributes["aria-pressed"] === "false"));
});

test("viewer bridge applies one physical transform and rejects foreign messages", { skip: !bundle }, async () => {
  const THREE = await import(pathToFileURL(path.join(bundle!, "vendor/three/build/three.module.js")).href);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 100);
  const model = new THREE.Group();
  const messages: Record<string, unknown>[] = [];
  const parent = { postMessage: (message: Record<string, unknown>) => messages.push(message) };
  const handlers = new Map<string, (event: Record<string, unknown>) => void>();
  const controls = { target: new THREE.Vector3(), enableDamping: true, autoRotate: false, update() {}, addEventListener() {} };
  const win = { moyaViewer: {} as Record<string, () => unknown>, addEventListener: (name: string, handler: (event: Record<string, unknown>) => void) => handlers.set(name, handler) };
  const source = await readFile(path.join(bundle!, "app.js"), "utf8");
  const bridge = source.slice(source.indexOf("// Same-origin bridge."), source.lastIndexOf("\ninit();"));
  const state = { ready: true, selected: null, labels: true, targetExplode: 0, explode: 0 };
  let visualUpdates = 0;
  vm.runInNewContext(bridge + "\ninstallBridge();", { THREE, isOriginal: false, window: win, parent, location: { origin: "https://preview.test" }, controls, camera, model, extent: 0.077, normalizer: 1.9 / 0.077, reducedMotion: false, state, viewIntent: "inspect", cameraTween: null, nodes: new Map(), groupNodes: new Map(), stage: { clientWidth: 800, clientHeight: 580 }, document: { documentElement: { dataset: {} }, body: { scrollHeight: 700 } }, ResizeObserver: class { observe() {} }, leaveTour() {}, fitView() {}, resize() {}, setTourPlaying() {}, setExplode() {}, applyExplosion() {}, updateVisuals() { visualUpdates++; }, select() {}, $() { return { click() {} }; } });
  const dispatch = (data: Record<string, unknown>, origin = "https://preview.test") => handlers.get("message")!({ origin, source: parent, data: { type: "lid:command", ...data } });
  dispatch({ action: "configure", compare: true }, "https://untrusted.test");
  assert.equal(model.scale.x, 1);
  dispatch({ action: "configure", compare: true });
  assert.equal(model.scale.x, 1.9 / 0.08);
  assert.equal(model.position.y, -0.01 * model.scale.x);
  assert.equal(controls.enableDamping, false);
  dispatch({ action: "camera", camera: { position: [2, 3, 4], target: [0.1, 0.2, 0.3], fov: 40 } });
  assert.deepEqual(camera.position.toArray(), [2, 3, 4]);
  assert.deepEqual(controls.target.toArray(), [0.1, 0.2, 0.3]);
  dispatch({ action: "camera", camera: { position: [], target: [1, 2, 3, 4, 5, 6], fov: 40 } });
  assert.deepEqual(camera.position.toArray(), [2, 3, 4]);
  dispatch({ action: "request-camera" });
  assert.ok(messages.some(message => message.kind === "camera"));
  const previousUpdates = visualUpdates;
  dispatch({ action: "configure", compare: false });
  assert.equal(model.scale.x, 1.9 / 0.077);
  assert.equal(controls.enableDamping, true);
  assert.equal(visualUpdates, previousUpdates + 1);
});
