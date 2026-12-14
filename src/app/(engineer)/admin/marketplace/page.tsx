import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, ExternalLink, User } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { SmartImg } from "@/components/smart-img";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/platform-admin";
import { imgUrl } from "@/lib/img";
import { formatPriceRange, isSampleProfile } from "@/lib/marketplace";
import { formatRelativeTime } from "@/lib/utils";
import { ReviewActions } from "./review-actions";

export const metadata = { title: "Review profiles | Furniche", robots: { index: false } };

async function load() {
  return prisma.marketplaceProfile.findMany({
    where: { OR: [{ isListed: true }, { reviewStatus: { not: "PENDING" } }] },
    select: {
      id: true, slug: true, kind: true, displayName: true, headline: true, bio: true, avatarUrl: true,
      specialties: true, areas: true, yearsExperience: true, priceMinPerM2: true, priceMaxPerM2: true,
      isListed: true, reviewStatus: true, reviewNote: true, reviewedAt: true, submittedAt: true, createdAt: true,
      user: { select: { email: true } },
      company: { select: { name: true, users: { where: { role: "ADMIN" }, select: { email: true }, take: 1 } } },
      portfolio: { orderBy: { order: "asc" }, take: 4, select: { id: true, imageUrl: true } },
      _count: { select: { portfolio: true } },
    },
    orderBy: [{ submittedAt: "asc" }, { createdAt: "asc" }],
  });
}

type Row = Awaited<ReturnType<typeof load>>[number];

function ProfileRow({ p }: { p: Row }) {
  const Icon = p.kind === "COMPANY" ? Building2 : User;
  const contact = p.user?.email ?? p.company?.users[0]?.email;
  const price = formatPriceRange(p.priceMinPerM2, p.priceMaxPerM2);
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
      <div className="flex items-start gap-3">
        <span className="w-12 h-12 rounded-xl bg-brand-50 overflow-hidden flex items-center justify-center shrink-0 relative">
          {p.avatarUrl ? (
            <SmartImg src={imgUrl("avatar", p.id, 160, p.avatarUrl)} className="w-full h-full" />
          ) : (
            <Icon size={20} className="text-brand-600" />
          )}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900 truncate">
            {p.displayName}
            {isSampleProfile(p.slug) && <span className="ml-1.5 text-[10px] font-semibold text-gray-400">SAMPLE</span>}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {p.kind === "COMPANY" ? "Company" : "Engineer"}
            {contact && ` · ${contact}`}
          </p>
          {p.headline && <p className="text-xs text-gray-700 mt-1">{p.headline}</p>}
        </div>
        <Link
          href={`/engineers/${p.slug}`}
          target="_blank"
          className="h-8 px-3 rounded-lg border border-gray-200 text-xs font-semibold text-gray-700 flex items-center gap-1 shrink-0"
        >
          <ExternalLink size={12} /> Open
        </Link>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
        <dt className="text-gray-400">Areas</dt>
        <dd className="text-gray-700 truncate">{p.areas.join(", ") || "—"}</dd>
        <dt className="text-gray-400">Specialties</dt>
        <dd className="text-gray-700 truncate">{p.specialties.join(", ") || "—"}</dd>
        <dt className="text-gray-400">Experience · price</dt>
        <dd className="text-gray-700">
          {p.yearsExperience != null ? `${p.yearsExperience} yrs` : "—"}
          {price && ` · ${price}`}
        </dd>
        <dt className="text-gray-400">{p.reviewedAt ? "Reviewed" : "Submitted"}</dt>
        <dd className="text-gray-700">
          {formatRelativeTime(p.reviewedAt ?? p.submittedAt ?? p.createdAt)}
          {!p.isListed && " · hidden by owner"}
        </dd>
      </dl>

      {p.portfolio.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {p.portfolio.map((ph) => (
            <SmartImg key={ph.id} src={imgUrl("portfolio", ph.id, 320, ph.imageUrl)} className="aspect-square rounded-lg" />
          ))}
        </div>
      )}
      <p className="mt-1 text-[11px] text-gray-400">{p._count.portfolio} portfolio photo{p._count.portfolio === 1 ? "" : "s"}</p>

      {p.reviewStatus === "REJECTED" && p.reviewNote && (
        <p className="mt-2 text-xs text-red-700 bg-red-50 rounded-lg px-3 py-2 whitespace-pre-line">{p.reviewNote}</p>
      )}

      <ReviewActions id={p.id} status={p.reviewStatus} />
    </div>
  );
}

export default async function MarketplaceReviewPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isPlatformAdmin(user)) notFound();

  const rows = await load();
  const waiting = rows.filter((r) => r.reviewStatus === "PENDING");
  const rejected = rows.filter((r) => r.reviewStatus === "REJECTED");
  const approved = rows.filter((r) => r.reviewStatus === "APPROVED");

  const section = (title: string, list: Row[], empty: string) => (
    <section>
      <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2 px-1">
        {title} · {list.length}
      </p>
      {list.length === 0 ? (
        <p className="text-xs text-gray-400 px-1">{empty}</p>
      ) : (
        <div className="space-y-3">{list.map((p) => <ProfileRow key={p.id} p={p} />)}</div>
      )}
    </section>
  );

  return (
    <PageShell>
      <div className="px-4 pt-12 pb-4 flex items-center gap-3">
        <Link href="/settings/marketplace" className="w-9 h-9 bg-white border border-gray-100 rounded-full flex items-center justify-center shrink-0">
          <ArrowLeft size={18} className="text-gray-600" />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Review profiles</h1>
          <p className="text-xs text-gray-500">Only approved profiles appear on the marketplace</p>
        </div>
      </div>
      <div className="px-4 pb-6 space-y-6">
        {section("Waiting for review", waiting, "Nothing waiting. New profiles appear here when engineers switch them on.")}
        {section("Not approved", rejected, "None.")}
        {section("Approved", approved, "None yet.")}
      </div>
    </PageShell>
  );
}
