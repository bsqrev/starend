/** Marks filler library entries in the admin's draft view. They never render on public pages. */
export function SampleTag() {
  return (
    <span
      title="Sample content — hidden on the live link until it's marked real in Library"
      className="inline-flex shrink-0 items-center rounded-[4px] border border-dashed border-bsq-warning/70 px-1.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-bsq-warning"
    >
      Sample
    </span>
  );
}
