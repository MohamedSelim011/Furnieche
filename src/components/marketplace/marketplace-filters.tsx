"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Filters = { q?: string; type?: string; area?: string; specialty?: string };

const TYPES = [
  { value: "", label: "Everyone" },
  { value: "engineer", label: "Engineers" },
  { value: "company", label: "Companies" },
];

export function MarketplaceFilters({
  current,
  areas,
  specialties,
  count,
}: {
  current: Filters;
  areas: readonly string[];
  specialties: readonly string[];
  count: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(current.q ?? "");
  // Set when q is changed by a button (chip / clear all) that already navigates
  const skipSearch = useRef(false);

  useEffect(() => {
    const fromUrl = current.q ?? "";
    if (fromUrl.trim() !== q.trim()) {
      skipSearch.current = true;
      setQ(fromUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current.q]);

  function apply(patch: Filters) {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...current, ...patch })) if (v) next.set(k, v);
    const qs = next.toString();
    startTransition(() => router.push(`${pathname}${qs ? `?${qs}` : ""}`, { scroll: false }));
  }

  // Search as you type, without a request per keystroke
  useEffect(() => {
    if (skipSearch.current) {
      skipSearch.current = false;
      return;
    }
    const trimmed = q.trim();
    if (trimmed === (current.q ?? "")) return;
    const t = setTimeout(() => apply({ q: trimmed || undefined }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const select =
    "h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-200";

  const chips = [
    current.q && { key: "q", label: `“${current.q}”` },
    current.type && { key: "type", label: TYPES.find((t) => t.value === current.type)?.label ?? current.type },
    current.area && { key: "area", label: current.area },
    current.specialty && { key: "specialty", label: current.specialty },
  ].filter(Boolean) as { key: keyof Filters; label: string }[];

  return (
    <div className="mt-6 rounded-2xl bg-white border border-gray-100 shadow-sm p-3 sm:p-4 space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <label className="relative block">
          <span className="sr-only">Search by name</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or style"
            className={cn(select, "pl-9")}
            type="search"
          />
        </label>
        <label className="block">
          <span className="sr-only">Type</span>
          <select className={select} value={current.type ?? ""} onChange={(e) => apply({ type: e.target.value || undefined })}>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Area</span>
          <select className={select} value={current.area ?? ""} onChange={(e) => apply({ area: e.target.value || undefined })}>
            <option value="">All areas</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="sr-only">Specialty</span>
          <select
            className={select}
            value={current.specialty ?? ""}
            onChange={(e) => apply({ specialty: e.target.value || undefined })}
          >
            <option value="">All specialties</option>
            {specialties.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-gray-700 flex items-center gap-1.5">
          {pending && <Loader2 size={12} className="animate-spin text-brand-600" />}
          {count} result{count === 1 ? "" : "s"}
        </span>
        {chips.map((c) => (
          <button
            key={c.key}
            onClick={() => {
              if (c.key === "q" && q) {
                skipSearch.current = true;
                setQ("");
              }
              apply({ [c.key]: undefined });
            }}
            className="flex items-center gap-1 rounded-full bg-brand-50 text-brand-700 font-semibold px-2.5 py-1"
          >
            {c.label} <X size={12} />
          </button>
        ))}
        {chips.length > 1 && (
          <button
            onClick={() => {
              if (q) {
                skipSearch.current = true;
                setQ("");
              }
              startTransition(() => router.push(pathname, { scroll: false }));
            }}
            className="text-gray-500 underline"
          >
            Clear all
          </button>
        )}
      </div>
    </div>
  );
}
