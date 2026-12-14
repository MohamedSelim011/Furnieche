import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { syncUser } from "@/lib/sync-user";
import { isStorageUrl } from "@/lib/storage";
import {
  CAIRO_AREAS, PROFILE_LIMITS, SPECIALTIES, missingForListing, type ProfileFor,
} from "@/lib/marketplace";
import { getProfileTarget, profileWhere, uniqueSlug } from "@/lib/marketplace-server";
import { isPlatformAdmin } from "@/lib/platform-admin";

async function auth(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  await syncUser(user);
  const target = req.nextUrl.searchParams.get("for") === "company" ? "company" : "me";
  return { userId: user.id, user, target: target as ProfileFor };
}

async function loadProfile(where: { userId: string } | { companyId: string }) {
  return prisma.marketplaceProfile.findFirst({
    where,
    include: { portfolio: { orderBy: { order: "asc" } } },
  });
}

function missingFor(profile: NonNullable<Awaited<ReturnType<typeof loadProfile>>>) {
  return missingForListing({ ...profile, portfolioCount: profile.portfolio.length });
}

// GET /api/marketplace/profile?for=me|company
export async function GET(req: NextRequest) {
  const a = await auth(req);
  if (!a) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const target = await getProfileTarget(a.userId, a.target);
  if (!target) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const profile = await loadProfile(profileWhere(target));
  const admin = isPlatformAdmin(a.user);
  return NextResponse.json({
    kind: target.kind,
    defaults: target.defaults,
    profile,
    missing: profile ? missingFor(profile) : null,
    ...(admin && {
      reviewQueue: await prisma.marketplaceProfile.count({ where: { reviewStatus: "PENDING", isListed: true } }),
    }),
  });
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) || null : null);
const int = (v: unknown, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? Math.min(Math.round(n), max) : null;
};
const pick = (v: unknown, allowed: readonly string[]) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string" && allowed.includes(x)))] : [];
const link = (v: unknown) => {
  const s = text(v, 200);
  if (!s) return null;
  const withProto = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  try {
    return new URL(withProto).protocol.startsWith("http") ? withProto : null;
  } catch {
    return null;
  }
};
const phone = (v: unknown) => {
  const s = text(v, 20);
  return s && /^[+\d][\d\s-]{6,}$/.test(s) ? s : null;
};

// PUT /api/marketplace/profile?for=me|company — create or update the profile details
export async function PUT(req: NextRequest) {
  const a = await auth(req);
  if (!a) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const target = await getProfileTarget(a.userId, a.target);
  if (!target) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  const displayName = text(b.displayName, PROFILE_LIMITS.displayName);
  if (!displayName) return NextResponse.json({ error: "Display name is required" }, { status: 400 });

  const priceMin = int(b.priceMinPerM2, 1_000_000);
  const priceMax = int(b.priceMaxPerM2, 1_000_000);
  if (priceMin && priceMax && priceMin > priceMax) {
    return NextResponse.json({ error: "Minimum price can't be higher than the maximum" }, { status: 400 });
  }

  const data = {
    displayName,
    headline: text(b.headline, PROFILE_LIMITS.headline),
    bio: text(b.bio, PROFILE_LIMITS.bio),
    avatarUrl: isStorageUrl(b.avatarUrl) ? b.avatarUrl : b.avatarUrl === null ? null : undefined,
    coverUrl: isStorageUrl(b.coverUrl) ? b.coverUrl : b.coverUrl === null ? null : undefined,
    specialties: pick(b.specialties, SPECIALTIES),
    areas: pick(b.areas, CAIRO_AREAS),
    yearsExperience: int(b.yearsExperience, 60),
    priceMinPerM2: priceMin,
    priceMaxPerM2: priceMax,
    phone: phone(b.phone),
    whatsapp: phone(b.whatsapp),
    website: link(b.website),
    instagram: link(b.instagram),
  };

  const where = profileWhere(target);
  const existing = await prisma.marketplaceProfile.findFirst({ where, select: { id: true } });
  if (existing) {
    await prisma.marketplaceProfile.update({ where: { id: existing.id }, data });
  } else {
    await prisma.marketplaceProfile.create({
      data: {
        ...data,
        avatarUrl: data.avatarUrl ?? target.defaults.avatarUrl,
        coverUrl: data.coverUrl ?? null,
        kind: target.kind,
        userId: target.userId,
        companyId: target.companyId,
        slug: await uniqueSlug(displayName),
      },
    });
  }

  const profile = (await loadProfile(where))!;
  // Editing can make a listed profile incomplete — take it off the marketplace if so
  const missing = missingFor(profile);
  if (profile.isListed && missing.length > 0) {
    await prisma.marketplaceProfile.update({ where: { id: profile.id }, data: { isListed: false } });
    profile.isListed = false;
  }
  return NextResponse.json({ profile, missing });
}

// PATCH /api/marketplace/profile?for=me|company — { isListed }
export async function PATCH(req: NextRequest) {
  const a = await auth(req);
  if (!a) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const target = await getProfileTarget(a.userId, a.target);
  if (!target) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const { isListed } = await req.json().catch(() => ({}));
  const profile = await loadProfile(profileWhere(target));
  if (!profile) return NextResponse.json({ error: "Create your profile first" }, { status: 400 });

  if (isListed === true) {
    const missing = missingFor(profile);
    if (missing.length > 0) {
      return NextResponse.json({ error: "Complete your profile before going public", missing }, { status: 400 });
    }
  }

  // Turning visibility on sends a not-yet-approved profile to the Furniche
  // review queue; it appears publicly only once approved. Approved profiles
  // can be hidden and shown again freely.
  const needsReview = isListed === true && profile.reviewStatus !== "APPROVED";
  const updated = await prisma.marketplaceProfile.update({
    where: { id: profile.id },
    data: {
      isListed: isListed === true,
      ...(isListed === true && !profile.listedAt && { listedAt: new Date() }),
      ...(needsReview && { reviewStatus: "PENDING", submittedAt: new Date(), reviewNote: null }),
    },
    include: { portfolio: { orderBy: { order: "asc" } } },
  });
  return NextResponse.json({ profile: updated, missing: missingFor(updated) });
}
