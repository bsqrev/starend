// Static text and data of the prospect page, from the design. Anything measured about the
// prospect's own site comes from the preview model instead (findings, counts, key numbers).
// Numbers that were specific to the design's sample lead have been removed (see the PR).

export const KHALED_PHOTO = "/presenter/khaled.jpg";
export const LOGO_PHOTO = "/prospect/logo.png";

export const TEAM = [
  { name: "Asha", src: "/team/asha.jpg" },
  { name: "Fahim", src: "/team/fahim.jpg" },
  { name: "Mahmudul", src: "/team/mahmudul.jpg" },
  { name: "Mehnaz", src: "/team/mehnaz.jpg" },
  { name: "Mitu", src: "/team/mitu.jpg" },
  { name: "Mutasim Billah", src: "/team/mutasim-billah.jpg" },
  { name: "Sawrov", src: "/team/sawrov.jpg" },
  { name: "Shantonu", src: "/team/shantonu.jpg" },
  { name: "Soalehin", src: "/team/soalehin.jpg" },
] as const;

export type PlanIcon = "content" | "security" | "compliance" | "technical";

export const PLAN_ITEMS: ReadonlyArray<{
  id: string;
  ind: "coral" | "sky" | "peri" | "slate";
  n: string;
  t: string;
  d: string;
  c: readonly string[];
  icon: PlanIcon;
}> = [
  { id: "content", ind: "coral", n: "B.1", t: "Content", d: "Page-by-page copy and photography direction that carries the new design.", c: ["Copywriting", "Photography direction"], icon: "content" },
  { id: "security", ind: "sky", n: "B.2", t: "Security", d: "Protection for the site and for the forms visitors trust with private details.", c: ["HTTPS and backups", "Spam protection"], icon: "security" },
  { id: "compliance", ind: "peri", n: "B.3", t: "Compliance", d: "The accessibility and privacy standards the practice is expected to meet.", c: ["WCAG 2.2", "Privacy and cookies"], icon: "compliance" },
  { id: "technical", ind: "slate", n: "B.4", t: "Technical", d: "Speed, hosting and the systems behind the contact form.", c: ["Performance", "CRM connected"], icon: "technical" },
];

export const PROCESS_STEPS = [
  { t: "Audit", day: "Day 1–2", od: "We scan every page and show you what we found.", big: "audit.pdf", tag: "Report", tagInd: "sky", chips: ["Every page", "Report"] },
  { t: "Free redesign", day: "Day 3–7", od: "You get a redesigned page first, free, before any commitment.", big: "home.fig", tag: "Free", tagInd: "mint", chips: ["Homepage", "Mobile", "Yours to keep"] },
  { t: "Plan", day: "Week 2", od: "We agree scope, timeline and price in one clear plan.", big: "plan.pdf", tag: "Agreed", tagInd: "peri", chips: ["Scope", "Timeline", "Price"] },
  { t: "Build", day: "Week 3–6", od: "We design, build and test every page together with you.", big: "v1.0", tag: "Building", tagInd: "coral", chips: ["Design", "Development", "Review"] },
  { t: "Launch & care", day: "Week 7+", od: "We launch, watch the numbers and keep improving.", big: "live", tag: "Care", tagInd: "mint", chips: ["Launch", "Support"] },
] as const;

export const TESTIMONIALS = [
  { initials: "KD", name: "Katherine Doyle", role: "Medical Director, Clearwater Family Medicine", rating: "4.9", quote: "“Honestly I was nervous handing our booking system to an agency, but Brandsquare just got it. They knew the HIPAA stuff better than we did. Staff stopped complaining, patients book online now and I finally sleep at night.”" },
  { initials: "BP", name: "Betzahire Pelayo", role: "Real estate agent", rating: "5.0", quote: "“Brandsquare completely transformed my online presence. The new website not only looks world class but also helped me close two major deals in the first month. The process was smooth, thoughtful and always aligned with my vision.”" },
  { initials: "NP", name: "Nishant Patel, MD, MBA", role: "Founder & CEO, SafeHavenMD", rating: "5.0", quote: "“I needed more than a logo, I needed clarity. Khaled and his team built a brand system that made me confident presenting to high level investors. Everything from color choices to messaging felt intentional and strategic.”" },
  { initials: "CG", name: "Cathy Mae Gruss", role: "Founder, Vision Partying", rating: "5.0", quote: "“Before working with Brandsquare my site was holding me back. Now it’s a lead generating machine. Their approach to design and copy gave my business credibility that immediately converted into clients.”" },
  { initials: "FC", name: "Fidan Cheikosman", role: "Writer & Editor, Meta", rating: "5.0", quote: "“It was a dream come true to work with Khaled & his team to design my website. From start to finish he was very considerate of my needs & goals to create an elegant & polished portfolio to showcase my work. I highly recommend Khaled for any & all website building projects, his skills & experiences are incomparable!”" },
] as const;

export const FAQ_ITEMS = [
  { q: "What industries does Brandsquare work with?", a: "We work with firms in healthcare, legal, finance and real estate. We build to the standards these industries require." },
  { q: "What does Brandsquare handle?", a: "Design, content, security, compliance and technical work for your website. The design comes first, and you take the other layers when it makes sense." },
  { q: "How do I get a consultation?", a: "Book a call with the form on this page. It is free, with no obligation, and we can sign an NDA first if you ask." },
  { q: "When can I reach you, and where are you?", a: "Every inquiry gets a reply within one business day, usually much sooner. Call times in the form are shown in Dhaka time (GMT+6). Our studio is in Uttara, Dhaka, and our headquarters is in Sheridan, Wyoming." },
  { q: "Do you speak languages other than English?", a: "This site and our calls are in English. If you need something else, tell us in the booking form." },
  { q: "Who do you work with?", a: "Founders and teams of all sizes, from early-stage startups to established brands." },
  { q: "Is the design really free?", a: "Yes. We send the redesign first, free of charge. Use it with or without us." },
] as const;

/**
 * The "Solved for you" tab. The design's own copy about what the rebuild does. The sample lead's
 * measured numbers are left out: these describe the rebuild, not the prospect's site.
 */
export const SOLVED_ITEMS = [
  { key: "tap", title: "Buttons and links are easy to tap", found: "Buttons and links were too small to tap.", why: "Sized for thumbs." },
  { key: "phone", title: "Contact on every page", found: "Pages had no way to get in touch.", why: "A way in on every page." },
  { key: "mic", title: "A voice before the call", found: "No voice or video of the founder up top.", why: "Voice or video up top." },
  { key: "star", title: "Reviews that look like your clients", found: "Reviews did not come from the same kind of case.", why: "Reviews by case type." },
  { key: "lay", title: "One calm look", found: "", why: "One look, every page." },
] as const;

export const SOLVED_COUNT = 5;
