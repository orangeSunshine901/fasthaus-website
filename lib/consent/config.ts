import { promptDecided, promptOpened } from "./prompt-metrics";

type PromptCallbacks = { onPromptOpen?: () => void; onPromptClose?: () => void };

export function initializeSilktide(onConsentChange: () => void, callbacks: PromptCallbacks = {}) {
  window.silktideConsentManager?.init({
    eventName: "stcm_consent_update",
    ...callbacks,
    onPromptOpen() {
      callbacks.onPromptOpen?.();
      promptOpened();
    },
    onConsentDecision: promptDecided,
    backdrop: { show: true },
    icon: { position: "bottomLeft" },
    prompt: { position: "bottomRight", showRejectNonEssentialButton: true },
    consentTypes: [
      {
        id: "essential",
        label: "Essential cookies",
        description:
          "<p>These cookies are required for Fasthaus to work correctly. They support essential features such as maintaining your shopping cart, processing checkout securely, remembering your cookie preferences and protecting the website from misuse. They cannot be disabled.</p>",
        required: true,
        gtag: ["functionality_storage", "security_storage"],
      },
      {
        id: "analytics",
        label: "Analytics cookies",
        description:
          "<p>These cookies help us understand how visitors use Fasthaus, which products and pages are most popular, and where we can improve the shopping experience. They may also support privacy-protected session replay and error monitoring.</p>",
        required: false,
        defaultValue: false,
        gtag: "analytics_storage",
        onAccept: onConsentChange,
        onReject: onConsentChange,
      },
      {
        id: "marketing",
        label: "Marketing cookies",
        description:
          "<p>These cookies help us measure advertising performance, understand which campaigns lead to visits or purchases, and show more relevant advertising on other websites and platforms.</p>",
        required: false,
        defaultValue: false,
        gtag: ["ad_storage", "ad_user_data", "ad_personalization"],
        onAccept: onConsentChange,
        onReject: onConsentChange,
      },
    ],
    text: {
      prompt: {
        description:
          "<p>Essential cookies keep your cart working. Optional cookies help us measure visits and ads.</p>",
        acceptAllButtonText: "Accept all",
        rejectNonEssentialButtonText: "Reject optional",
        rejectNonEssentialButtonAccessibleLabel: "Reject optional cookies",
        acceptAllButtonAccessibleLabel: "Accept all cookies",
        preferencesButtonText: "Cookie settings",
        preferencesButtonAccessibleLabel: "Cookie settings",
      },
      preferences: {
        title: "Customize your cookie preferences",
        description:
          "<p>We respect your right to privacy. You can choose not to allow optional cookie types. Your preferences apply across Fasthaus.</p>",
        saveButtonText: "Save and close",
        saveButtonAccessibleLabel: "Save your cookie preferences",
        creditLinkText: "Consent Manager by Silktide",
        creditLinkAccessibleLabel: "Visit Silktide Consent Manager",
      },
    },
  });
}
