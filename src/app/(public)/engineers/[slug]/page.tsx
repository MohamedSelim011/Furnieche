import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Briefcase, Building2, EyeOff, Info, Globe, Instagram, Lock, MapPin, MessageSquare, Sparkles, User, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { imgUrl } from "@/lib/img";
import { formatPriceRange, isSampleProfile } from "@/lib/marketplace";
import { cardSelect, toCard } from "@/lib/marketplace-public";
import { SmartImg } from "@/components/smart-img";
import { EngineerCard } from "@/components/marketplace/engineer-card";
import { PortfolioGallery } from "./portfolio-gallery";
import { getViewer } from "@/lib/viewer";
import { isPlatformAdmin } from "@/lib/platform-admin";

async function getProfile(slug: string) {
  return prisma.marketplaceProfile.findUnique({
    where: { slug },
    include: {
      portfolio: { orderBy: { order: "asc" }, select: { id: true, imageUrl: true, caption: true } },
      user: { select: { id: true, companyId: true } },
    },
  });
}

/** Hidden or not-yet-approved profiles are only visible to their owner, the company's admins and Furniche reviewers. */
async function canPreview(profile: NonNullable<Awaited<ReturnType<typeof getProfile>>>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;
  if (profile.userId === user.id || isPlatformAdmin(user)) return true;
  if (profile.companyId) {
    const me = await prisma.user.findUnique({ where: { id: user.id }, select: { companyId: true, role: true } });
    return me?.companyId === profile.companyId && me.role === "ADMIN";
  }
  return false;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await prisma.marketplaceProfile.findUnique({
    where: { slug },
    select: { displayName: true, headline: true, kind: true, isListed: true, reviewStatus: true },
  });
  if (!p?.isListed || p.reviewStatus !== "APPROVED") return { title: "Furniche", robots: { index: false } };
  if (isSampleProfile(slug)) return { title: `${p.displayName} (sample profile) | Furniche`, robots: { index: false } };
  const what = p.kind === "COMPANY" ? "Interior design company" : "Interior engineer";
  return {
    title: `${p.displayName} — ${what} in Cairo | Furniche`,
    description: p.headline ?? `${what} in Cairo on Furniche.`,
  };
}

export default async function EngineerProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const profile = await getProfile(slug);
  if (!profile) notFound();
  const preview = !profile.isListed || profile.reviewStatus !== "APPROVED";
  if (preview && !(await canPreview(profile))) notFound();

  // Guests get a preview; any signed-in account sees the full profile
  const viewer = await getViewer();
  const full = viewer.kind !== "guest";
  const joinHref = `/join?next=${encodeURIComponent(`/engineers/${profile.slug}`)}`;
  const sample = isSampleProfile(profile.slug);
  const PREVIEW_PHOTOS = 3;
  const shownPortfolio = full ? profile.portfolio : profile.portfolio.slice(0, PREVIEW_PHOTOS);
  const hiddenPhotos = profile.portfolio.length - shownPortfolio.length;

  // Company page lists its listed engineers; engineer page links to their listed company
  const [team, company] = await Promise.all([
    profile.kind === "COMPANY" && profile.companyId
      ? prisma.marketplaceProfile.findMany({
          where: { kind: "ENGINEER", isListed: true, reviewStatus: "APPROVED", user: { companyId: profile.companyId } },
          select: cardSelect,
        })
      : Promise.resolve([]),
    profile.kind === "ENGINEER" && profile.user?.companyId
      ? prisma.marketplaceProfile.findFirst({
          where: { companyId: profile.user.companyId, isListed: true, reviewStatus: "APPROVED" },
          select: { slug: true, displayName: true },
        })
      : Promise.resolve(null),
  ]);

  const price = formatPriceRange(profile.priceMinPerM2, profile.priceMaxPerM2);
  const KindIcon = profile.kind === "COMPANY" ? Building2 : User;

  return (
    <div className="max-w-5xl mx-auto px-4 pt-4 pb-8">
      {sample && (
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-gray-100 border border-gray-200 px-4 py-3 text-sm text-gray-700">
          <Info size={16} className="shrink-0 mt-0.5" />
          <span>
            <strong>Sample profile.</strong> This is an example showing how engineers appear on Furniche. It isn&apos;t a real
            engineer and can&apos;t be contacted.
          </span>
        </div>
      )}

      {preview && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-800">
          <EyeOff size={16} className="shrink-0" />
          <span className="flex-1">
            {!profile.isListed
              ? "Only you can see this. This profile is hidden from the marketplace."
              : profile.reviewStatus === "REJECTED"
                ? "Not public: this profile wasn't approved yet."
                : "Not public yet: this profile is waiting for review by the Furniche team."}
          </span>
          <Link href="/settings/marketplace" className="font-semibold underline shrink-0">Manage</Link>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="relative h-40 sm:h-56 bg-gradient-to-br from-brand-100 via-[#f3ede4] to-oak-100">
          {profile.coverUrl && <SmartImg src={imgUrl("pcover", profile.id, 1600, profile.coverUrl)} loading="eager" className="w-full h-full" />}
        </div>
        <div className="px-5 sm:px-8 pb-6">
          <div className="-mt-12 flex items-end gap-4">
            <span className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl border-4 border-white bg-brand-50 overflow-hidden shadow-md shrink-0">
              {profile.avatarUrl ? (
                <SmartImg src={imgUrl("avatar", profile.id, 320, profile.avatarUrl)} loading="eager" className="w-full h-full" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-brand-700">
                  {profile.displayName[0]?.toUpperCase()}
                </span>
              )}
            </span>
          </div>
          <div className="mt-3 flex flex-col sm:flex-row sm:items-start gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{profile.displayName}</h1>
                <span className="flex items-center gap-1 rounded-full bg-gray-100 text-gray-600 px-2.5 py-1 text-xs font-semibold">
                  <KindIcon size={12} /> {profile.kind === "COMPANY" ? "Company" : "Engineer"}
                </span>
              </div>
              {profile.headline && <p className="mt-1 text-base text-gray-600">{profile.headline}</p>}
              {company && (
                <p className="mt-1 text-sm text-gray-500">
                  Works at{" "}
                  <Link href={`/engineers/${company.slug}`} className="font-semibold text-brand-700 hover:underline">
                    {company.displayName}
                  </Link>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-gray-600">
                <span className="flex items-center gap-1.5">
                  <Sparkles size={14} className="text-oak-600" /> New on Furniche — no reviews yet
                </span>
                {profile.areas.length > 0 && (
                  <span className="flex items-center gap-1.5"><MapPin size={14} /> {profile.areas.join(", ")}</span>
                )}
                {profile.yearsExperience !== null && (
                  <span className="flex items-center gap-1.5"><Briefcase size={14} /> {profile.yearsExperience} years experience</span>
                )}
                <span className="flex items-center gap-1.5"><Wallet size={14} /> {price ?? "Contact for pricing"}</span>
              </div>
            </div>
            <div className="sm:w-64 shrink-0">
              {sample ? (
                <>
                  <button
                    disabled
                    className="w-full h-12 rounded-xl bg-gray-200 text-gray-500 font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <MessageSquare size={18} /> Contact disabled
                  </button>
                  <p className="mt-1.5 text-[11px] text-gray-400 text-center">Sample profiles can&apos;t be contacted</p>
                </>
              ) : full ? (
                <>
                  <button
                    disabled
                    className="w-full h-12 rounded-xl bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 opacity-60 cursor-not-allowed"
                  >
                    <MessageSquare size={18} /> Request a consultation
                  </button>
                  <p className="mt-1.5 text-[11px] text-gray-400 text-center">Requests open soon</p>
                </>
              ) : (
                <>
                  <Link
                    href={joinHref}
                    className="w-full h-12 rounded-xl bg-brand-600 text-white font-semibold flex items-center justify-center gap-2 hover:bg-brand-700"
                  >
                    <MessageSquare size={18} /> Join free to contact
                  </Link>
                  <p className="mt-1.5 text-[11px] text-gray-400 text-center">Takes a minute — just email, phone and area</p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6 min-w-0">
          {profile.portfolio.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3">
                Portfolio <span className="text-sm font-medium text-gray-400">· {profile.portfolio.length} photos</span>
              </h2>
              <PortfolioGallery items={shownPortfolio} />
              {!full && hiddenPhotos > 0 && (
                <Link
                  href={joinHref}
                  className="mt-2 flex items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-200 bg-white/70 py-4 text-sm font-semibold text-brand-700 hover:bg-white"
                >
                  <Lock size={15} /> Join free to see {hiddenPhotos} more photo{hiddenPhotos === 1 ? "" : "s"}
                </Link>
              )}
            </section>
          )}
          {profile.bio && (
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="text-lg font-bold text-gray-900 mb-2">About</h2>
              {full || profile.bio.length <= 220 ? (
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{profile.bio}</p>
              ) : (
                <div className="relative">
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{profile.bio.slice(0, 220)}…</p>
                  <Link href={joinHref} className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
                    <Lock size={13} /> Join free to read more
                  </Link>
                </div>
              )}
            </section>
          )}
          {full && team.length > 0 && (
            <section>
              <h2 className="text-lg font-bold text-gray-900 mb-3">Team</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {team.map((t) => <EngineerCard key={t.id} card={toCard(t)} />)}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          {profile.specialties.length > 0 && (
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="text-sm font-bold text-gray-900 mb-3">Specialties</h2>
              <div className="flex flex-wrap gap-1.5">
                {profile.specialties.map((s) => (
                  <span key={s} className="rounded-full bg-brand-50 text-brand-700 px-3 py-1 text-xs font-semibold">{s}</span>
                ))}
              </div>
            </section>
          )}
          {full && (profile.website || profile.instagram) && (
            <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-2">
              <h2 className="text-sm font-bold text-gray-900 mb-1">Links</h2>
              {profile.website && (
                <a href={profile.website} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 text-sm text-brand-700 hover:underline truncate">
                  <Globe size={14} className="shrink-0" /> {profile.website.replace(/^https?:\/\//, "")}
                </a>
              )}
              {profile.instagram && (
                <a href={profile.instagram} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center gap-2 text-sm text-brand-700 hover:underline truncate">
                  <Instagram size={14} className="shrink-0" /> Instagram
                </a>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
