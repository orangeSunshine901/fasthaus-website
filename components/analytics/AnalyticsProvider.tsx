"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import posthog from "posthog-js";
import { posthogConfig } from "@/lib/analytics/posthog-config";
import { capture, captureException, setAnalyticsConsent } from "@/lib/analytics/client";
import { readSilktideAnalyticsConsent } from "@/lib/consent/silktide";
import {
  AnalyticsConsentContext,
  type AnalyticsConsentState,
} from "@/providers/AnalyticsConsentContext";

let started = false;

// `useSearchParams` suspends while a static route is prerendered, and whatever
// sits inside that boundary is thrown away and rebuilt at hydration. Keeping it
// in a leaf of its own means the page tree is never the thing being rebuilt.
function PageViewTracker({ consent }: { consent: AnalyticsConsentState }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastPageView = useRef<string | null>(null);

  useEffect(() => {
    if (consent !== "granted" || pathname.startsWith("/admin")) {
      lastPageView.current = null;
      return;
    }

    const query = searchParams.toString();
    const pageViewKey = query ? `${pathname}?${query}` : pathname;
    if (lastPageView.current === pageViewKey) return;

    lastPageView.current = pageViewKey;
    capture("$pageview", { $current_url: window.location.href });
  }, [pathname, searchParams, consent]);

  return null;
}

export default function AnalyticsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [consent, setConsent] = useState<AnalyticsConsentState>("unknown");
  const previousConsent = useRef<AnalyticsConsentState>("unknown");

  const applyConsent = useCallback((requestedConsent: AnalyticsConsentState) => {
    const nextConsent = pathname.startsWith("/admin") ? "denied" : requestedConsent;
    if (previousConsent.current === nextConsent) return;

    previousConsent.current = nextConsent;
    setConsent(nextConsent);

    const granted = nextConsent === "granted";
    const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
    if (granted && token && !started) {
      posthog.init(token, posthogConfig());
      started = true;
    }
    setAnalyticsConsent(granted && started);
    if (!started) return;

    if (granted) {
      posthog.opt_in_capturing();
      posthog.startSessionRecording();
      return;
    }

    if (nextConsent === "denied") {
      posthog.stopSessionRecording();
      posthog.opt_out_capturing();
      posthog.reset();
    }
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;
    let attempts = 0;
    let timer: number | undefined;

    const restoreConsent = () => {
      if (cancelled) return;

      const restored = readSilktideAnalyticsConsent();
      if (restored !== "unknown" || attempts >= 50) {
        applyConsent(restored);
        return;
      }

      attempts += 1;
      timer = window.setTimeout(restoreConsent, 100);
    };

    restoreConsent();

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [applyConsent]);

  useEffect(() => {
    const onConsentChange = () => applyConsent(readSilktideAnalyticsConsent());
    window.addEventListener("fasthaus:consent-change", onConsentChange);
    return () => window.removeEventListener("fasthaus:consent-change", onConsentChange);
  }, [applyConsent]);

  useEffect(() => {
    if (consent !== "granted") return;

    const onError = (event: ErrorEvent) =>
      captureException(event.error ?? event.message, { source: "window_error" });
    const onRejection = (event: PromiseRejectionEvent) =>
      captureException(event.reason, { source: "unhandled_rejection" });

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, [consent]);

  return (
    <AnalyticsConsentContext.Provider value={consent}>
      <Suspense fallback={null}>
        <PageViewTracker consent={consent} />
      </Suspense>
      {children}
    </AnalyticsConsentContext.Provider>
  );
}
