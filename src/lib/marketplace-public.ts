import { prisma } from "@/lib/prisma";
import { imgUrl } from "@/lib/img";
import { isSampleProfile } from "@/lib/marketplace";

export type PublicCard = {
  id: string;
  slug: string;
  kind: "ENGINEER" | "COMPANY";
  displayName: string;
  headline: string | null;
  avatar: string | null;
  cover: string | null;
  specialties: string[];
  areas: string[];
  yearsExperience: number | null;
  priceMinPerM2: number | null;
  priceMaxPerM2: number | null;
};

const cardSelect = {
  id: true, slug: true, kind: true, displayName: true, headline: true, avatarUrl: true, coverUrl: true,
  specialties: true, areas: true, yearsExperience: true, priceMinPerM2: true, priceMaxPerM2: true,
  portfolio: { orderBy: { order: "asc" as const }, take: 1, select: { id: true, imageUrl: true } },
} as const;

type CardRow = {
  id: string; slug: string; kind: "ENGINEER" | "COMPANY"; displayName: string; headline: string | null;
  avatarUrl: string | null; coverUrl: string | null; specialties: string[]; areas: string[];
  yearsExperience: number | null; priceMinPerM2: number | null; priceMaxPerM2: number | null;
  portfolio: { id: string; imageUrl: string }[];
};

export function toCard(p: CardRow): PublicCard {
  const first = p.portfolio[0];
  return {
    id: p.id,
    slug: p.slug,
    kind: p.kind,
    displayName: p.displayName,
    headline: p.headline,
    avatar: p.avatarUrl ? imgUrl("avatar", p.id, 160, p.avatarUrl) : null,
    // Card image: the cover photo, else the first portfolio photo
    cover: p.coverUrl
      ? imgUrl("pcover", p.id, 640, p.coverUrl)
      : first
        ? imgUrl("portfolio", first.id, 640, first.imageUrl)
        : null,
    specialties: p.specialties,
    areas: p.areas,
    yearsExperience: p.yearsExperience,
    priceMinPerM2: p.priceMinPerM2,
    priceMaxPerM2: p.priceMaxPerM2,
  };
}

/** Listed profiles; featured (paid) first, then newest. */
export async function listPublicProfiles(filters: { area?: string; specialty?: string; kind?: "ENGINEER" | "COMPANY"; q?: string }) {
  const now = new Date();
  const rows = await prisma.marketplaceProfile.findMany({
    where: {
      isListed: true,
      reviewStatus: "APPROVED",
      ...(filters.area && { areas: { has: filters.area } }),
      ...(filters.specialty && { specialties: { has: filters.specialty } }),
      ...(filters.kind && { kind: filters.kind }),
      ...(filters.q && {
        OR: [
          { displayName: { contains: filters.q, mode: "insensitive" as const } },
          { headline: { contains: filters.q, mode: "insensitive" as const } },
          { bio: { contains: filters.q, mode: "insensitive" as const } },
        ],
      }),
    },
    select: { ...cardSelect, featuredUntil: true, listedAt: true },
    take: 60,
  });
  rows.sort((a, b) => {
    // Real engineers always come before sample profiles
    const sa = isSampleProfile(a.slug) ? 1 : 0;
    const sb = isSampleProfile(b.slug) ? 1 : 0;
    if (sa !== sb) return sa - sb;
    const fa = a.featuredUntil && a.featuredUntil > now ? 1 : 0;
    const fb = b.featuredUntil && b.featuredUntil > now ? 1 : 0;
    if (fa !== fb) return fb - fa;
    return (b.listedAt?.getTime() ?? 0) - (a.listedAt?.getTime() ?? 0);
  });
  return rows.map(toCard);
}

export { cardSelect };
