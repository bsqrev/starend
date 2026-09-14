import type { SectionKey } from "@/lib/sections";
import type { TrackEventType } from "@/lib/validation/track";

export type TrackDetail = { type: TrackEventType; label?: string | null; section?: SectionKey | null };

export const TRACK_EVENT = "bsq:track";

/** Records an engagement event from any component on the prospect page. A no-op when <Tracker> isn't mounted. */
export function track(type: TrackEventType, label?: string | null, section?: SectionKey | null) {
  window.dispatchEvent(new CustomEvent<TrackDetail>(TRACK_EVENT, { detail: { type, label, section } }));
}
