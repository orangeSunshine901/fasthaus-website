# FastHaus analytics

PostHog is initialized in `instrumentation-client.ts` and remains opted out, with persistence disabled, until the visitor accepts Analytics cookies in Silktide Consent Manager. Silktide is the only source of truth for consent. Declining stops recording, opts out, disables persistence, and resets the anonymous identity.

All forms, visible text, and element attributes are masked in replay. Autocapture is disabled; only pageviews, exceptions, and the events below are sent. Never add email, phone, address, payment fields, authentication values, or free text to event properties.

## Environment

Meta Pixel `1466510308227580` is configured with `NEXT_PUBLIC_META_PIXEL_ID`. Its shared client sends `PageView` after Silktide Marketing consent on the home, collection, product and standalone After Hours pages. Withdrawal pauses the pixel and removes its attribution cookies. No unconditional noscript image is included because it would bypass consent. The Pixel sends `ViewContent` for the selected product SKU when consent is granted and on variant changes. It remains suspended on checkout and order pages.

With Marketing consent, `/api/analytics/meta/cart` sends `AddToCart` for successful quantity increases and `InitiateCheckout` once per visit with a settled, nonempty cart. Both use the Conversions API. The server checks the session cart and calculates values from its prices in fils, converted to AED. It shares the catalog SKUs, quantities, values and the same attribution fields as Purchase. It never forwards checkout form fields, raw referrer queries or cart IDs.

Only the separate payment confirmation flow can send `Purchase`. A successful test of a cart event verifies the server connection but does not establish that a paid order was received by Meta.

Set `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` and `NEXT_PUBLIC_POSTHOG_HOST` (EU default: `https://eu.i.posthog.com`). Confirmed purchases are captured from the order confirmation page only after Silktide restores granted Analytics consent.

## Event taxonomy

| Event | Trigger | Key properties |
| --- | --- | --- |
| `collection_viewed` | Collection/category loads | `collection`, `product_count` |
| `product_impression` | At least half of the card image becomes visible after analytics consent, once per mounted card | product identity, default variant, category, price, currency |
| `product_link_clicked` | Card image, title or collection hero link clicked | source, product name, destination |
| `product_viewed` | Product page visible after consent, once per product per mount | product identity, selected variant, category/collection, price, stock, made-to-order |
| `product_option_selected` | Colour changes | product ID, option type/value, price |
| `product_image_viewed` | Gallery image selected | product ID, image index |
| `addon_selected` | Add-on selected | product/add-on identity, price, currency |
| `product_added_to_cart` | Add to cart / buy now | product identity, price, quantity, cart value |
| `cart_viewed` | Non-empty cart loads/changes | item count, cart value, currency |
| `checkout_started` | One entry to /checkout with a loaded, nonempty cart, no pending mutations and analytics consent | item count, cart value before discount, currency |
| `purchase_completed` | Confirmed order page loads with Analytics consent | order ID, revenue, currency, item count |
| `enquiry_started` | Contact submit starts | none |
| `enquiry_submitted` | Contact API succeeds | none |

Marketing attribution, referrer, device, and geographic properties should use PostHog's standard automatically enriched properties rather than duplicating client-derived values.

## PostHog setup

Create these insights in the PostHog UI and add them to the named dashboards:

- **Website Overview:** unique visitors, pageviews, sessions, top paths, referrers, UTM source/medium/campaign.
- **Product Performance:** `product_impression`, `product_viewed`, add-to-cart rate grouped by product/category/collection.
- **Ecommerce Performance:** revenue and purchases, average order value, product-view → add-to-cart → checkout → purchase funnel.
- **UX & Technical Health:** `$exception`, rage/dead clicks, checkout failures, replay links filtered by journey events.

Funnels:

1. `product_viewed` → `product_added_to_cart` → `checkout_started` → `purchase_completed`
2. `product_viewed` → `product_option_selected` → `product_added_to_cart`
3. `cart_viewed` → `addon_selected` → `purchase_completed`
4. `product_viewed` → `enquiry_submitted`

Feature flags require no extra provider: import `posthog` from `posthog-js` and use `posthog.isFeatureEnabled()` only after consent.


## After Hours

The standalone game uses the same PostHog and Silktide configuration as the storefront. It is separately bundled because static rewrites do not mount the Next.js providers. See `docs/after-hours.md` for event definitions, consent behavior, feedback forms, dashboard links and delivery state. Feedback text is collected only by the explicitly submitted hosted survey, never as a gameplay event property.
