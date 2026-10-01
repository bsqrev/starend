import { Status } from "@/components/evacor-ui/status";

/** Marks filler library entries in the admin's draft view. They never render on public pages. Coral is "Review": the entry still needs a real one. */
export function SampleTag() {
  return (
    <Status tone="coral" title="Sample content, hidden on the live link until it's marked real in Library" className="shrink-0">
      Sample
    </Status>
  );
}
