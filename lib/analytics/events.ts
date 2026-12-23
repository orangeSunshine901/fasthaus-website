export const collectionLayout = "light-switch";

export const analyticsEvents = {
  collectionViewed: "collection_viewed",
  collectionLightChanged: "collection_light_changed",
  productLinkClicked: "product_link_clicked",
  productViewed: "product_viewed",
  productOptionSelected: "product_option_selected",
  productImageViewed: "product_image_viewed",
  productAddedToCart: "product_added_to_cart",
  cartViewed: "cart_viewed",
  addonSelected: "addon_selected",
  checkoutStarted: "checkout_started",
  purchaseCompleted: "purchase_completed",
  enquiryStarted: "enquiry_started",
  enquirySubmitted: "enquiry_submitted",
  productImpression: "product_impression",
  afterHoursViewed: "after_hours_viewed",
  afterHoursEntered: "after_hours_entered",
  afterHoursStarted: "after_hours_started",
  afterHoursRoundStarted: "after_hours_round_started",
  afterHoursGuessSubmitted: "after_hours_guess_submitted",
  afterHoursLampDiscovered: "after_hours_lamp_discovered",
  afterHoursHintUsed: "after_hours_hint_used",
  afterHoursCompleted: "after_hours_completed",
  afterHoursRestarted: "after_hours_restarted",
  afterHoursShopClicked: "after_hours_shop_clicked",
  afterHoursFeedbackOpened: "after_hours_feedback_opened",
  afterHoursLanguageSelected: "after_hours_language_selected",
  afterHoursExited: "after_hours_exited",
  afterHoursInvitationShown: "after_hours_invitation_shown",
  afterHoursInvitationDismissed: "after_hours_invitation_dismissed",
  afterHoursInvitationClicked: "after_hours_invitation_clicked",
} as const;

export type AnalyticsEvent = (typeof analyticsEvents)[keyof typeof analyticsEvents];
export type AnalyticsProperties = Record<string, string | number | boolean | null | undefined>;
