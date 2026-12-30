import { z } from "zod";

const signal = z
  .object({
    prompt: z.string().uuid(),
    screen: z.enum(["mobile", "larger"]),
    state: z.enum(["shown", "accepted", "rejected", "analytics_only", "marketing_only", "left"]),
  })
  .strict();

// The project gets a counter event, not the browser request. The same synthetic
// sender is used for every display. The random prompt key joins its two signals.
export function counterEvent(input: unknown) {
  const result = signal.safeParse(input);
  if (!result.success) return null;
  const { prompt, screen, state } = result.data;
  return {
    event: "consent_prompt",
    properties: {
      distinct_id: "fasthaus-consent-counter",
      $process_person_profile: false,
      $geoip_disable: true,
      $ip: null,
      prompt_id: prompt,
      screen_group: screen,
      decision: state,
      version: 1,
    },
  };
}
