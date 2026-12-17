import "@/app/web/prospect.css";
import type { PreviewModel } from "@/lib/preview-model";
import Audit from "./audit";
import Background from "./background";
import BookingPopup from "./booking-popup";
import Faq from "./faq";
import Cta from "./cta";
import Hero from "./hero";
import Plan from "./plan";
import Process from "./process";
import SideGuide from "./side-guide";
import Trusted from "./trusted";
import { FAQ_ITEMS } from "./prospect-content";
import MobileCta from "@/components/preview/mobile-cta";

/**
 * The prospect page, drawn as the design artboard. Everything sits under #bsq-root, so the design's
 * page styles (prospect.css) stay on this page. Measured content comes from the model; the design's
 * own copy is the default for everything else.
 */
export default function ProspectPage({ model }: { model: PreviewModel }) {
  const t = model.copy;
  const hasAudit = model.findings.length > 0;
  const faqItems = model.library.faqs.length > 0 ? model.library.faqs.map((f) => ({ q: f.question, a: f.answer })) : FAQ_ITEMS;

  return (
    <div id="bsq-root" className="relative min-h-screen overflow-x-clip">
      <Background />
      <SideGuide hasAudit={hasAudit} />
      <div style={{ height: 72 }} />
      <main>
        <Hero model={model} />
        {hasAudit && <Audit findings={model.findings} />}
        <Plan />
        <Process />
        <Trusted />
        <Faq title={t.faqTitle} items={faqItems} />
        <Cta title={t.ctaTitle} body={t.ctaBody} />
      </main>
      <BookingPopup />
      <MobileCta calLink="#cta" label={t.ctaSticky} />
    </div>
  );
}
