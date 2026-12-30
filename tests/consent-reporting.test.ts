import test from "node:test";
import assert from "node:assert/strict";
import { promptCounter, type PromptSignal } from "../lib/consent/prompt-metrics.ts";
import { counterEvent } from "../lib/consent/prompt-server.ts";

const prompt = "780a68d8-1561-4f42-bc65-bd6730910573";

test("one visible display plus one first decision, no persisted preference or replay counted", () => {
  for (const [analytics, marketing, state] of [
    [true, true, "accepted"],
    [false, false, "rejected"],
    [true, false, "analytics_only"],
    [false, true, "marketing_only"],
  ] as const) {
    const messages: PromptSignal[] = [];
    const counter = promptCounter((event) => messages.push(event));
    counter.decide(true, true);
    counter.show(prompt, "mobile");
    counter.show("duplicate", "larger");
    counter.decide(analytics, marketing);
    counter.decide(!analytics, !marketing);
    counter.leave();
    assert.deepEqual(messages, [
      { prompt, screen: "mobile", state: "shown" },
      { prompt, screen: "mobile", state },
    ]);
  }
});

test("exiting an unanswered prompt is not rejection, errors do not block choices", () => {
  const states: string[] = [];
  const counter = promptCounter((signal) => {
    states.push(signal.state);
    throw Error("offline");
  });
  counter.leave();
  counter.show(prompt, "larger");
  counter.leave();
  counter.leave();
  assert.deepEqual(states, ["shown", "left"]);
});

test("only allowlisted counters reach PostHog, with a single non-shopper identity", () => {
  const input = { prompt, state: "rejected", screen: "mobile" };
  const event = counterEvent(input)!;
  assert.deepEqual(event.properties, {
    distinct_id: "fasthaus-consent-counter",
    $process_person_profile: false,
    $geoip_disable: true,
    $ip: null,
    prompt_id: prompt,
    decision: "rejected",
    screen_group: "mobile",
    version: 1,
  });
  for (const invalid of [
    { email: "user@example.org" },
    { url: "/?fbclid=private" },
    { prompt: "visitor" },
    { state: "custom string" },
    { screen: "device fingerprint" },
    { distinct_id: "customer" },
  ])
    assert.equal(counterEvent({ ...input, ...invalid }), null);
});

test("first-party handler rejects foreign or identifying requests and forwards only counter fields", async () => {
  const { build } = await import("esbuild");
  const { runInNewContext } = await import("node:vm");
  const result = await build({
    entryPoints: ["app/api/consent-count/route.ts"],
    bundle: true,
    write: false,
    platform: "node",
    format: "iife",
    globalName: "route",
  });
  const env = { VERCEL_ENV: "preview", NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "test-token" };
  const forwarded: string[] = [];
  const context = {
    process: { env },
    URL,
    Request,
    Response,
    AbortSignal,
    console,
    fetch: async (url: URL, init: RequestInit) => {
      assert.equal(url.href, "https://eu.i.posthog.com/i/v0/e/");
      forwarded.push(JSON.stringify(init));
      return new Response(null, { status: 200 });
    },
  };
  const route = runInNewContext(result.outputFiles[0].text + ";route", context);
  const send = async (data: object = {}, origin = "https://www.fasthaus.ae") => {
    const body = JSON.stringify({ prompt, state: "rejected", screen: "mobile", ...data });
    const request = new Request("https://www.fasthaus.ae/api/consent-count", {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "content-length": String(body.length),
        "x-forwarded-for": "192.0.2.44",
        cookie: "test=never-forward-this",
        referer: "https://www.fasthaus.ae/?fbclid=private-click",
      },
      body,
    });
    return (await route.POST(request)).status;
  };
  assert.equal(await send(), 204);
  assert.equal(forwarded.length, 0);
  env.VERCEL_ENV = "production";
  assert.equal(await send({}, "https://other.invalid"), 403);
  assert.equal(await send({ email: "nobody@example.org" }), 400);
  assert.equal(await send({ long: "x".repeat(1024) }), 413);
  assert.equal(await send(), 204);
  assert.equal(forwarded.length, 1);
  assert.doesNotMatch(forwarded[0], /private-click|never-forward-this|192\.0\.2\.44/);
  assert.match(forwarded[0], /consent_prompt/);
});
