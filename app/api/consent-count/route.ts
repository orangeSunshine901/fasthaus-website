import { allowRequest } from "@/lib/cart/rate-limit";
import { counterEvent } from "@/lib/consent/prompt-server";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const size = Number(request.headers.get("content-length") ?? "0");
  if (!size || size > 512) return new Response(null, { status: 413 });
  if (!allowRequest(request, "consent-count", 90)) return new Response(null, { status: 429 });
  const event = counterEvent(await request.json().catch(() => null));
  if (!event) return new Response(null, { status: 400 });

  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  if (process.env.VERCEL_ENV !== "production" || !token) return new Response(null, { status: 204 });
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";
  try {
    const response = await fetch(new URL("/i/v0/e/", host), {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(3000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: token, ...event }),
    });
    if (response.ok) return new Response(null, { status: 204 });
  } catch {
    /* Do not log the request or body. */
  }
  console.warn("Consent counter delivery failed");
  return new Response(null, { status: 502 });
}
