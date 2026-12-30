// One random key per prompt. Never persist it or associate it with a shopper.
export type PromptState =
  | "shown"
  | "accepted"
  | "rejected"
  | "analytics_only"
  | "marketing_only"
  | "left";
export type PromptSignal = { prompt: string; state: PromptState; screen: "mobile" | "larger" };

export function promptCounter(send: (signal: PromptSignal) => void) {
  let current: Omit<PromptSignal, "state"> | undefined;

  function record(state: PromptState) {
    if (!current) return;
    const message = { ...current, state };
    if (state !== "shown") current = undefined;
    try {
      send(message);
    } catch {
      /* Counting must never block a consent choice. */
    }
  }

  return {
    show(prompt: string, screen: PromptSignal["screen"]) {
      if (current) return;
      current = { prompt, screen };
      record("shown");
    },
    decide(analytics: boolean, marketing: boolean) {
      record(
        analytics
          ? marketing
            ? "accepted"
            : "analytics_only"
          : marketing
            ? "marketing_only"
            : "rejected"
      );
    },
    leave() {
      record("left");
    },
  };
}

const counter = promptCounter((message) => {
  void fetch("/api/consent-count", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "origin",
    cache: "no-store",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(message),
  }).catch(() => undefined);
});

let opened = false;
function countVisiblePrompt() {
  if (!opened || document.visibilityState !== "visible" || !window.crypto?.randomUUID) return;
  document.removeEventListener("visibilitychange", countVisiblePrompt);
  counter.show(
    window.crypto.randomUUID(),
    window.matchMedia("(max-width: 767px)").matches ? "mobile" : "larger"
  );
}

function clearListeners() {
  opened = false;
  document.removeEventListener("visibilitychange", countVisiblePrompt);
  window.removeEventListener("pagehide", onExit);
}

function onExit(event: PageTransitionEvent) {
  // A back/forward cache restore can still produce an explicit decision.
  if (event.persisted) return;
  clearListeners();
  counter.leave();
}

export function promptOpened() {
  if (opened) return;
  opened = true;
  window.addEventListener("pagehide", onExit);
  document.addEventListener("visibilitychange", countVisiblePrompt);
  countVisiblePrompt();
}

export function promptDecided(choices: Record<string, boolean>) {
  if (!opened || typeof choices.analytics !== "boolean" || typeof choices.marketing !== "boolean")
    return;
  clearListeners();
  counter.decide(choices.analytics, choices.marketing);
}
