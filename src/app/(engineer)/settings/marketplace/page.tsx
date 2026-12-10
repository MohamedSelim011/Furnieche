"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, ExternalLink, Loader2, Pencil, User } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { SmartImg } from "@/components/smart-img";
import { imgUrl } from "@/lib/img";
import { cn } from "@/lib/utils";
import type { ProfileFor } from "@/lib/marketplace";
import { toast } from "sonner";

type ProfileSummary = {
  kind: "ENGINEER" | "COMPANY";
  defaults: { displayName: string; avatarUrl: string | null };
  profile: {
    id: string;
    slug: string;
    displayName: string;
    headline: string | null;
    avatarUrl: string | null;
    isListed: boolean;
  } | null;
  missing: string[] | null;
};

function ProfileCard({ target, data, onChange }: { target: ProfileFor; data: ProfileSummary; onChange: (d: ProfileSummary) => void }) {
  const [toggling, setToggling] = useState(false);
  const p = data.profile;
  const missing = data.missing ?? [];
  const Icon = target === "company" ? Building2 : User;

  async function toggle() {
    if (!p) return;
    setToggling(true);
    try {
      const res = await fetch(`/api/marketplace/profile?for=${target}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isListed: !p.isListed }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error);
      onChange({ ...data, profile: { ...p, isListed: body.profile.isListed }, missing: body.missing });
      toast.success(body.profile.isListed ? "You're now visible on the marketplace" : "Hidden from the marketplace");
    } catch (err) {
      toast.error(err instanceof Error && err.message ? err.message : "Couldn't change visibility");
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <div className="flex items-center gap-3">
        {p?.avatarUrl ? (
          <SmartImg src={imgUrl("avatar", p.id, 160, p.avatarUrl)} className="w-14 h-14 rounded-2xl shrink-0" />
        ) : (
          <span className="w-14 h-14 rounded-2xl bg-brand-50 flex items-center justify-center shrink-0">
            <Icon size={22} className="text-brand-600" />
          </span>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            {target === "company" ? "Company profile" : "Your engineer profile"}
          </p>
          <p className="text-base font-bold text-gray-900 truncate">{p?.displayName ?? data.defaults.displayName}</p>
          {p?.headline && <p className="text-xs text-gray-500 truncate">{p.headline}</p>}
        </div>
        <span
          className={cn(
            "text-[11px] font-bold rounded-full px-2.5 py-1 shrink-0",
            !p ? "bg-gray-100 text-gray-500" : p.isListed ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"
          )}
        >
          {!p ? "Not set up" : p.isListed ? "Visible" : "Hidden"}
        </span>
      </div>

      {p && missing.length > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50/70 border border-amber-100 p-3">
          <p className="text-xs font-semibold text-amber-800 mb-1">To appear on the marketplace, add:</p>
          <ul className="text-xs text-amber-800 space-y-0.5">
            {missing.map((m) => <li key={m}>• {m}</li>)}
          </ul>
        </div>
      )}

      {p && (
        <label className={cn("mt-3 flex items-center gap-3 rounded-xl border p-3", missing.length > 0 ? "opacity-60" : "cursor-pointer")}>
          <span className="flex-1">
            <span className="block text-sm font-semibold text-gray-900">Show on marketplace</span>
            <span className="block text-xs text-gray-500">Customers in Cairo can find and view this profile</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={p.isListed}
            disabled={toggling || (missing.length > 0 && !p.isListed)}
            onClick={toggle}
            className={cn("relative w-12 h-7 rounded-full transition-colors shrink-0", p.isListed ? "bg-green-500" : "bg-gray-300")}
          >
            <span className={cn("absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all", p.isListed ? "left-6" : "left-1")} />
            {toggling && <Loader2 size={12} className="absolute inset-0 m-auto animate-spin text-gray-500" />}
          </button>
        </label>
      )}

      <div className="mt-3 flex gap-2">
        <Link
          href={`/settings/marketplace/${target}`}
          className="flex-1 h-10 rounded-xl bg-brand-600 text-white text-sm font-semibold flex items-center justify-center gap-1.5"
        >
          <Pencil size={14} /> {p ? "Edit profile" : "Create profile"}
        </Link>
        {p && (
          <Link
            href={`/engineers/${p.slug}`}
            target="_blank"
            className="h-10 px-4 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 flex items-center justify-center gap-1.5"
          >
            <ExternalLink size={14} /> View
          </Link>
        )}
      </div>
    </div>
  );
}

export default function MarketplaceSettingsPage() {
  const [me, setMe] = useState<ProfileSummary | null>(null);
  const [company, setCompany] = useState<ProfileSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/marketplace/profile?for=me").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/marketplace/profile?for=company").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([m, c]) => {
        setMe(m);
        setCompany(c);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <PageShell>
      <div className="px-4 pt-12 pb-4 flex items-center gap-3">
        <Link href="/settings" className="w-9 h-9 bg-white border border-gray-100 rounded-full flex items-center justify-center shrink-0">
          <ArrowLeft size={18} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Marketplace</h1>
          <p className="text-xs text-gray-500">How customers in Cairo find you</p>
        </div>
      </div>

      <div className="px-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 size={24} className="text-brand-600 animate-spin" />
          </div>
        ) : (
          <>
            {me && <ProfileCard target="me" data={me} onChange={setMe} />}
            {company && <ProfileCard target="company" data={company} onChange={setCompany} />}
            {!company && (
              <p className="text-xs text-gray-400 px-1">
                Company profiles can be managed by your company&apos;s admins.
              </p>
            )}
            <p className="text-xs text-gray-400 px-1 pt-2">
              Profiles start hidden. Your phone and WhatsApp stay private. Customers will reach you through
              requests in Furniche.
            </p>
          </>
        )}
      </div>
    </PageShell>
  );
}
