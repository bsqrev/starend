// Filler for the pitch library until real entries are written. Every entry is
// `sample: true`, so none of it appears on a public preview page — see
// src/lib/validation/library.ts. Names are placeholders on purpose.
// Only relative imports: compiled into the plain-node test build.
import type { LibraryInput } from "./validation/library";

export const DEFAULT_LIBRARY: LibraryInput = {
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
  testimonials: [
    {
      quote:
        "Sample testimonial. Replace with a real quote from a client, in their words, with their permission — what changed after launch and how the project felt.",
      name: "Sample Client",
      role: "Managing Partner, Sample Law Firm",
      sample: true,
    },
    {
      quote:
        "Sample testimonial. Short and specific beats long and general: one outcome, one detail about working together.",
      name: "Sample Client",
      role: "Practice Owner, Sample Dental",
      sample: true,
    },
    {
      quote: "Sample testimonial. A third quote from a different industry shows the approach isn't a one-off.",
      name: "Sample Client",
      role: "Director, Sample Real Estate",
      sample: true,
    },
  ],
  caseStudies: [
    {
      client: "Sample Law Firm",
      industry: "Legal",
      summary:
        "Sample case study. One or two sentences on where the client started, what we rebuilt, and what happened after launch.",
      results: [
        { metric: "0.0×", label: "Sample result" },
        { metric: "00%", label: "Sample result" },
      ],
      url: "",
      sample: true,
    },
    {
      client: "Sample Dental Practice",
      industry: "Healthcare",
      summary: "Sample case study. Replace with a real project and results measured from the client's own analytics.",
      results: [
        { metric: "00", label: "Sample result" },
        { metric: "0.0s", label: "Sample result" },
      ],
      url: "",
      sample: true,
    },
  ],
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
  guarantee: {
    title: "Sample guarantee",
    body: "Sample text. Only publish a guarantee the agency has agreed to honour — for example what happens if the launch date slips.",
    sample: true,
  },
  faqs: [
    {
      question: "Do we have to change hosts or domains?",
      answer: "Sample answer. Explain what happens to their domain, email and hosting during the switch.",
      sample: true,
    },
    {
      question: "How much of our time does it take?",
      answer: "Sample answer. Be specific about the calls and reviews needed from them.",
      sample: true,
    },
    {
      question: "What happens to our Google rankings?",
      answer: "Sample answer. Describe how old URLs are redirected and what is checked after launch.",
      sample: true,
    },
    {
      question: "Can we update the site ourselves afterwards?",
      answer: "Sample answer. Describe how edits work after handover.",
      sample: true,
    },
  ],
};
