// What the pitch library starts with. The rebuild pillars, what's included and the process are drafts
// (`sample: true`), so none of them appears on a public preview page until someone vouches for them; see
// src/lib/validation/library.ts. There are no made-up testimonials, case studies, guarantee or FAQ answers:
// those stay empty until they are real. The findings are the audit measured on guymullerlaw.com on
// 2 Oct 2026, kept as a worked example to copy from.
// Only relative imports: compiled into the plain-node test build.
import audit from "./data/guymuller-audit.json";
import type { LibraryFinding, LibraryInput } from "./validation/library";

export const DEFAULT_LIBRARY: LibraryInput = {
  findings: (audit as Array<Omit<LibraryFinding, "sample">>).map((finding) => ({ ...finding, sample: false })),
  pillars: [
    {
      icon: "speed",
      title: "Fast on a bad connection",
      body: "The rebuild is pre-rendered static pages on a global edge network. There is no database or plugin stack to wait on, so pages arrive in one trip.",
      sample: true,
    },
    {
      icon: "robust",
      title: "Nothing to break or hack",
      body: "No admin login on the public site, no plugins to patch, no server to fall over. Static files are about as hard to take down as a website gets.",
      sample: true,
    },
    {
      icon: "ux",
      title: "Built for the person enquiring",
      body: "Every page leads somewhere: call, text or write in, from any page, with tap targets sized for thumbs and forms that tell people what happens next.",
      sample: true,
    },
    {
      icon: "brand",
      title: "A brand that looks like the firm",
      body: "One type system, a tight palette and consistent spacing, so the site reads as one confident practice instead of years of add-ons.",
      sample: true,
    },
  ],
  testimonials: [],
  caseStudies: [],
  included: [
    { title: "Copy written for your clients", body: "Page copy written from your practice areas and intake questions.", sample: true },
    { title: "Design system and brand polish", body: "Type, colour and components set up once and used everywhere.", sample: true },
    { title: "Every page rebuilt", body: "Not just the homepage: services, about, contact and legal pages.", sample: true },
    { title: "Enquiry paths that work", body: "Call, text and form on every page, with submissions sent where you want them.", sample: true },
    { title: "Search and speed basics", body: "Titles, descriptions, redirects from old URLs and a clean Lighthouse report.", sample: true },
    { title: "Edit it yourself", body: "A simple way to change text, add pages and post updates without a developer.", sample: true },
  ],
  process: [
    { title: "Kick-off call", duration: "Day 1", body: "We agree the pages, collect logins and confirm what matters most to your clients.", sample: true },
    { title: "Copy and design", duration: "Week 1", body: "Full page copy and designs for review. You comment once; we revise.", sample: true },
    { title: "Build", duration: "Week 2", body: "Every page built, forms connected, old URLs redirected.", sample: true },
    { title: "Launch", duration: "Week 3", body: "Final checks on phones and laptops, then we switch the domain over with no downtime.", sample: true },
  ],
  // Left empty on purpose: only a promise the agency has agreed to honour belongs here.
  guarantee: { title: "", body: "", sample: true },
  faqs: [],
};
