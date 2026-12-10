import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { CAIRO_AREAS, SPECIALTIES } from "@/lib/marketplace";
import { listPublicProfiles } from "@/lib/marketplace-public";
import { EngineerCard } from "@/components/marketplace/engineer-card";
import { cn } from "@/lib/utils";
import { getViewer } from "@/lib/viewer";

export const metadata: Metadata = {
  title: "Find an interior engineer in Cairo | Furniche",
  description: "Browse interior engineers and design companies in Cairo, see their work, and request a consultation.",
};

function filterHref(current: Record<string, string | undefined>, key: string, value: string | undefined) {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...current, [key]: value })) if (v) next.set(k, v);
  const qs = next.toString();
  return `/engineers${qs ? `?${qs}` : ""}`;
}

export default async function EngineersPage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string; specialty?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const area = CAIRO_AREAS.find((a) => a === sp.area);
  const specialty = SPECIALTIES.find((s) => s === sp.specialty);
  const kind = sp.type === "company" ? "COMPANY" : sp.type === "engineer" ? "ENGINEER" : undefined;
  const [cards, viewer] = await Promise.all([listPublicProfiles({ area, specialty, kind }), getViewer()]);
  const current = { area, specialty, type: sp.type };

  const pill = (active: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
      active ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
    );

  return (
    <div className="max-w-5xl mx-auto px-4 pt-8 pb-4">
      <h1 className="text-3xl sm:text-4xl font-bold text-brand-800">Find an interior engineer in Cairo</h1>
      <p className="mt-2 text-gray-600 max-w-2xl">
        Browse engineers and design companies, see real project photos, and request a consultation.
      </p>

      {viewer.kind === "guest" && (
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl bg-brand-600 text-white p-4">
          <p className="flex-1 text-sm">
            <strong>Create a free account</strong> to see full profiles and portfolios, and contact engineers when you&apos;re ready.
          </p>
          <Link href="/join" className="shrink-0 text-center rounded-xl bg-white text-brand-700 px-4 py-2 text-sm font-semibold">
            Join free
          </Link>
        </div>
      )}

      <div className="mt-6 space-y-2">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <Link href={filterHref(current, "type", undefined)} className={pill(!kind)}>Everyone</Link>
          <Link href={filterHref(current, "type", "engineer")} className={pill(kind === "ENGINEER")}>Engineers</Link>
          <Link href={filterHref(current, "type", "company")} className={pill(kind === "COMPANY")}>Companies</Link>
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <Link href={filterHref(current, "area", undefined)} className={pill(!area)}>All areas</Link>
          {CAIRO_AREAS.map((a) => (
            <Link key={a} href={filterHref(current, "area", a)} className={pill(area === a)}>{a}</Link>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <Link href={filterHref(current, "specialty", undefined)} className={pill(!specialty)}>All specialties</Link>
          {SPECIALTIES.map((s) => (
            <Link key={s} href={filterHref(current, "specialty", s)} className={pill(specialty === s)}>{s}</Link>
          ))}
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="mt-12 flex flex-col items-center text-center py-12">
          <SearchX size={32} className="text-gray-300 mb-3" />
          <p className="text-base font-semibold text-gray-700">No engineers match these filters yet</p>
          <p className="text-sm text-gray-500 mt-1">We&apos;re onboarding engineers across Cairo. Try fewer filters.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((c) => <EngineerCard key={c.id} card={c} />)}
        </div>
      )}
    </div>
  );
}
