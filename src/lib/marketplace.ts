// Client-safe marketplace constants and helpers (no database access here).

export const CAIRO_AREAS = [
  "New Cairo",
  "Fifth Settlement",
  "Rehab",
  "Madinaty",
  "Shorouk",
  "New Capital",
  "Heliopolis",
  "Nasr City",
  "Maadi",
  "Mokattam",
  "Zamalek",
  "Downtown",
  "Dokki & Mohandessin",
  "Giza",
  "Sheikh Zayed",
  "6th of October",
] as const;

export const SPECIALTIES = [
  "Residential interiors",
  "Turnkey finishing",
  "Kitchens",
  "Furniture design",
  "Offices",
  "Retail & showrooms",
  "Restaurants & cafes",
  "Hotels & hospitality",
  "Clinics & medical",
  "Industrial",
  "Landscape",
] as const;

export const PROFILE_LIMITS = {
  displayName: 60,
  headline: 90,
  bio: 1200,
  bioMin: 40,
  caption: 120,
  portfolioMin: 3,
  portfolioMax: 12,
} as const;

export type ProfileFor = "me" | "company";

export type CompletenessInput = {
  displayName: string | null;
  avatarUrl: string | null;
  headline: string | null;
  bio: string | null;
  specialties: string[];
  areas: string[];
  portfolioCount: number;
};

/** What's still missing before a profile may appear on the marketplace. */
export function missingForListing(p: CompletenessInput): string[] {
  const missing: string[] = [];
  if (!p.displayName?.trim()) missing.push("Display name");
  if (!p.avatarUrl) missing.push("Profile photo or logo");
  if (!p.headline?.trim()) missing.push("Headline");
  if ((p.bio?.trim().length ?? 0) < PROFILE_LIMITS.bioMin) missing.push(`About (at least ${PROFILE_LIMITS.bioMin} characters)`);
  if (p.specialties.length === 0) missing.push("At least one specialty");
  if (p.areas.length === 0) missing.push("At least one area you serve");
  if (p.portfolioCount < PROFILE_LIMITS.portfolioMin) missing.push(`At least ${PROFILE_LIMITS.portfolioMin} portfolio photos`);
  return missing;
}

/** Sample profiles (mock-ups showing how the marketplace works) use this slug prefix. */
export const SAMPLE_SLUG_PREFIX = "sample-";

export function isSampleProfile(slug: string): boolean {
  return slug.startsWith(SAMPLE_SLUG_PREFIX);
}

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function formatPriceRange(min: number | null, max: number | null): string | null {
  const f = (n: number) => new Intl.NumberFormat("en").format(n);
  if (min && max) return `EGP ${f(min)}–${f(max)} / m²`;
  if (min) return `From EGP ${f(min)} / m²`;
  if (max) return `Up to EGP ${f(max)} / m²`;
  return null;
}
