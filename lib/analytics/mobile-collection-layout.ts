import posthog from "posthog-js";
import { hasAnalyticsConsent } from "./client";

export const mobileCollectionLayoutFlag = "mobile-collection-grid-first";

const exposureStorageKey = "fasthaus:mobile-collection-layout-session";

export function rememberMobileCollectionExposure(): boolean {
  if (!hasAnalyticsConsent()) return false;

  try {
    const sessionId = posthog.sessionManager?.checkAndGetSessionAndWindowId().sessionId;
    if (!sessionId) return false;
    window.sessionStorage.setItem(exposureStorageKey, sessionId);
    return true;
  } catch {
    return false;
  }
}

export function hasMobileCollectionExposureInSession(): boolean {
  if (!hasAnalyticsConsent()) return false;

  try {
    const exposedSessionId = window.sessionStorage.getItem(exposureStorageKey);
    if (!exposedSessionId) return false;

    // Use the same inactivity check as event capture before crediting a product view.
    return posthog.sessionManager?.checkAndGetSessionAndWindowId().sessionId === exposedSessionId;
  } catch {
    return false;
  }
}
