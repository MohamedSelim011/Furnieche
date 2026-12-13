import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { SAMPLE_SLUG_PREFIX, slugify, type ProfileFor } from "@/lib/marketplace";

export type ProfileTarget = {
  kind: "ENGINEER" | "COMPANY";
  userId: string | null;
  companyId: string | null;
  /** Used to pre-fill a brand-new profile */
  defaults: { displayName: string; avatarUrl: string | null };
};

/**
 * Which profile the signed-in user may edit: their own engineer profile, or
 * their company's profile if they are a company admin. Null when not allowed.
 */
export async function getProfileTarget(userId: string, target: ProfileFor): Promise<ProfileTarget | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true, avatarUrl: true, role: true, companyId: true, company: { select: { name: true, logoUrl: true } } },
  });
  // Marketplace customers can't have engineer or company profiles
  if (!user || user.role === "CLIENT") return null;

  if (target === "me") {
    return {
      kind: "ENGINEER",
      userId,
      companyId: null,
      defaults: { displayName: user.name ?? user.email.split("@")[0], avatarUrl: user.avatarUrl },
    };
  }

  if (!user.companyId || !user.company || user.role !== "ADMIN") return null;
  return {
    kind: "COMPANY",
    userId: null,
    companyId: user.companyId,
    defaults: { displayName: user.company.name, avatarUrl: user.company.logoUrl },
  };
}

export function profileWhere(t: ProfileTarget) {
  return t.kind === "ENGINEER" ? { userId: t.userId! } : { companyId: t.companyId! };
}

/** A unique, readable URL slug like "nour-design-studio" (or with a short suffix if taken). */
export async function uniqueSlug(name: string): Promise<string> {
  let base = slugify(name) || "engineer";
  // Never let a real profile look like a sample one
  if (base.startsWith(SAMPLE_SLUG_PREFIX)) base = `pro-${base}`;
  for (let i = 0; i < 5; i++) {
    const candidate = i === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const taken = await prisma.marketplaceProfile.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  return `${base}-${randomBytes(4).toString("hex")}`;
}

/** Project photos this profile's owner may put in their portfolio. */
export function portfolioCandidatesWhere(t: ProfileTarget) {
  const project =
    t.kind === "ENGINEER"
      ? { OR: [{ engineerId: t.userId! }, { members: { some: { userId: t.userId! } } }] }
      : { companyId: t.companyId! };
  return { type: "IMAGE" as const, folder: { project } };
}
