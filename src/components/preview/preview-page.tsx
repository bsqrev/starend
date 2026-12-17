import type { PreviewModel } from "@/lib/preview-model";
import ProspectPage from "@/components/prospect/prospect-page";
import PreviewTracker from "./tracker";

/** The prospect-facing page: the design's layout, with the engagement tracker around it. Shared by /web/[slug] and the admin's draft view. */
export default function PreviewPage({ model, track }: { model: PreviewModel; track: boolean }) {
  return (
    <PreviewTracker slug={model.slug} enabled={track}>
      {/* The page is always the Brand theme, wherever it renders (the admin's draft view is outside /web). */}
      <div data-theme="brand">
        <ProspectPage model={model} />
      </div>
    </PreviewTracker>
  );
}
