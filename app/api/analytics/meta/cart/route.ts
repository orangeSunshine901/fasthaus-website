import { type NextRequest } from "next/server";
import { z } from "zod";
import { metaCookie } from "@/lib/analytics/meta-shared";
import { getCart } from "@/lib/cart/service";
import { allowRequest } from "@/lib/cart/rate-limit";
import { buildMetaCartEvent, deliverMetaCart, metaServerConfig } from "@/lib/analytics/meta-server";

const input = z.object({
  consent: z.literal(true),
  fbc: z.string().max(1024).optional(),
  eventId: z.string().uuid(),
  added: z.array(z.object({
    item_id: z.string().min(1).max(64),
    quantity: z.number().int().min(1).max(10),
  }).strict()).min(1).max(10).optional(),
}).strict();

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return new Response(null, { status: 403 });
  if (!allowRequest(request, "meta-cart", 20)) return new Response(null, { status: 429 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const config = metaServerConfig();
  if (!config) return new Response(null, { status: 204 });
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  try {
    const ip = request.headers.get("x-vercel-forwarded-for") ?? request.headers.get("x-forwarded-for");
    const referer = request.headers.get("referer");
    const event = buildMetaCartEvent(await getCart({ readOnly: true }), {
      consent: parsed.data.consent,
      fbp: request.cookies.get("_fbp")?.value ?? null,
      fbc: metaCookie(parsed.data.fbc, "fbc") ?? metaCookie(request.cookies.get("_fbc")?.value, "fbc") ?? null,
      client_ip_address: ip?.split(",")[0].trim() ?? null,
      client_user_agent: request.headers.get("user-agent")?.slice(0, 1024) ?? null,
    }, parsed.data, referer ? new URL(referer).pathname : "/cart");
    if (event) await deliverMetaCart(config, event);
  } catch {
    console.warn("Meta cart measurement unavailable.");
  }
  return new Response(null, { status: 204 });
}
