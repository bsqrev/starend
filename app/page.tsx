import Link from "next/link";
import { notFound } from "next/navigation";
import { allLeads } from "@/lib/leads";

export default function Home() {
  // Lists every prospect, so it only exists under `npm run dev`.
  if (process.env.NODE_ENV !== "development") notFound();

  const leads = allLeads();
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="font-[family-name:var(--font-display)] text-4xl font-semibold tracking-tight">
        Redesign previews
      </h1>
      <p className="mt-3 text-moss">
        One page per prospect. Add an entry to <code>data/leads.json</code> and it appears here.
      </p>
      <ul className="mt-10 border-t border-rule">
        {leads.map((lead) => (
          <li key={lead.slug} className="border-b border-rule py-4">
            <Link href={`/preview/${lead.slug}`} className="flex justify-between gap-4 hover:text-moss">
              <span className="font-medium">{lead.company}</span>
              <span className="text-dust">/preview/{lead.slug}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
