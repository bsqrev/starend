// Payloads the prospect page sends to /api/track. Nothing here is trusted: the
// route clamps totals against the visit's real start time.
// Only relative imports: compiled into the plain-node test build.
import { z } from "zod";
import { SECTION_KEYS } from "../sections";

export const MAX_EVENTS_PER_BEAT = 50;
const MAX_ACTIVE_MS = 24 * 60 * 60 * 1000;

export const EVENT_TYPES = [
  /** A section became the one mostly on screen for the first time this visit. */
  "section_view",
  /** Any link or button click; label is its data-track name or text. */
  "click",
  /** A booking link. */
  "cta",
  /** Finished dragging the side-by-side divider; label is the final position. */
  "compare_drag",
  /** Switched the side-by-side between desktop and phone; label is the view. */
  "compare_view",
  /** Clicked into one of the live sites; label is which one. */
  "site_interact",
  "faq_open",
] as const;

export type TrackEventType = (typeof EVENT_TYPES)[number];

const section = z.enum(SECTION_KEYS).nullable();

export const trackEventSchema = z.object({
  type: z.enum(EVENT_TYPES),
  section,
  label: z.string().max(80).nullable(),
  /** Client clock, epoch ms. */
  at: z.number().int().nonnegative(),
});

export const startPayloadSchema = z.object({
  kind: z.literal("start"),
  slug: z.string().min(1).max(80),
  visitorId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/),
  referrer: z.string().max(500).optional(),
});

export const beatPayloadSchema = z.object({
  kind: z.literal("beat"),
  visitId: z.string().min(10).max(40),
  /** Totals for the whole visit so far; a repeated or reordered beat is harmless. */
  activeMs: z.number().int().min(0).max(MAX_ACTIVE_MS),
  maxScroll: z.number().int().min(0).max(100),
  section,
  sectionMs: z.partialRecord(z.enum(SECTION_KEYS), z.number().int().min(0).max(MAX_ACTIVE_MS)),
  events: z.array(trackEventSchema).max(MAX_EVENTS_PER_BEAT),
});

export const trackPayloadSchema = z.discriminatedUnion("kind", [startPayloadSchema, beatPayloadSchema]);

export type TrackEvent = z.infer<typeof trackEventSchema>;
export type StartPayload = z.infer<typeof startPayloadSchema>;
export type BeatPayload = z.infer<typeof beatPayloadSchema>;
export type SectionMs = BeatPayload["sectionMs"];

/** Keeps the larger value per section, so beats arriving out of order never lower a total. */
export function mergeSectionMs(existing: SectionMs, incoming: SectionMs, capMs: number): SectionMs {
  const out: SectionMs = { ...existing };
  for (const key of SECTION_KEYS) {
    const next = Math.min(incoming[key] ?? 0, capMs);
    if (next > (out[key] ?? 0)) out[key] = next;
  }
  return out;
}

export function parseSectionMs(value: unknown): SectionMs {
  const parsed = beatPayloadSchema.shape.sectionMs.safeParse(value);
  return parsed.success ? parsed.data : {};
}
