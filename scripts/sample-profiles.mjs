// Adds or removes the sample marketplace profiles (fictional engineers shown
// with a "Sample profile" label so the marketplace isn't empty at launch).
//
//   node scripts/sample-profiles.mjs add      # create / refresh them
//   node scripts/sample-profiles.mjs remove   # delete them all
//
// Every sample uses a "sample-" slug; the app labels those, sorts them after
// real engineers, disables contact and keeps them out of search engines.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const img = (name) => `/images/samples/${name}.jpg`;

const SAMPLES = [
  {
    slug: "sample-nour-adel",
    kind: "ENGINEER",
    displayName: "Nour Adel",
    headline: "Interior engineer · modern apartments & family homes",
    bio: "I design bright, practical apartments for families, from first sketch to the last handle. Most of my work is full turnkey finishing in New Cairo, with a weekly photo update so you always know where things stand.",
    specialties: ["Residential interiors", "Turnkey finishing"],
    areas: ["New Cairo", "Fifth Settlement", "Rehab"],
    yearsExperience: 9,
    priceMinPerM2: 4500,
    priceMaxPerM2: 7500,
    cover: "apartment-lounge",
    portfolio: ["apartment-living", "apartment-lounge", "loft-living"],
  },
  {
    slug: "sample-karim-mansour",
    kind: "ENGINEER",
    displayName: "Karim Mansour",
    headline: "Kitchens and custom furniture that fit the way you live",
    bio: "Kitchens are where most budgets go wrong. I plan storage, appliances and lighting around how you actually cook, then build the cabinetry and furniture with workshops I have worked with for years.",
    specialties: ["Kitchens", "Furniture design"],
    areas: ["Sheikh Zayed", "6th of October"],
    yearsExperience: 12,
    priceMinPerM2: 3800,
    priceMaxPerM2: 6000,
    cover: "kitchen-island",
    portfolio: ["kitchen-minimal", "kitchen-island", "apartment-living"],
  },
  {
    slug: "sample-salma-fathy",
    kind: "ENGINEER",
    displayName: "Salma Fathy",
    headline: "Villa finishing, inside and out",
    bio: "I manage villa projects end to end: facades, pools and landscaping as well as the interiors. Clear drawings, a fixed schedule, and one person accountable for the whole job.",
    specialties: ["Turnkey finishing", "Landscape", "Residential interiors"],
    areas: ["Madinaty", "Shorouk", "New Capital"],
    yearsExperience: 7,
    priceMinPerM2: null,
    priceMaxPerM2: null,
    cover: "villa-white",
    portfolio: ["villa-white", "villa-pool", "villa-facade"],
  },
  {
    slug: "sample-omar-khaled",
    kind: "ENGINEER",
    displayName: "Omar Khaled",
    headline: "Office and retail fit-outs delivered on schedule",
    bio: "I fit out offices and showrooms that have to open on a fixed date. Phased work, clear weekly reporting and a snag list closed before handover.",
    specialties: ["Offices", "Retail & showrooms"],
    areas: ["Nasr City", "Heliopolis", "New Capital"],
    yearsExperience: 11,
    priceMinPerM2: 3200,
    priceMaxPerM2: 5500,
    cover: "office-meeting",
    portfolio: ["office-meeting", "office-workspace", "loft-living"],
  },
  {
    slug: "sample-oakline-interiors",
    kind: "COMPANY",
    displayName: "Oakline Interiors",
    headline: "Full-service interior design and turnkey finishing",
    bio: "A team of interior engineers, site supervisors and workshop partners handling homes and boutique hospitality projects from design to handover.",
    specialties: ["Residential interiors", "Turnkey finishing", "Hotels & hospitality"],
    areas: ["New Cairo", "Madinaty", "Shorouk", "New Capital"],
    yearsExperience: 15,
    priceMinPerM2: 5000,
    priceMaxPerM2: 9000,
    cover: "villa-garden",
    portfolio: ["villa-modern", "villa-garden", "apartment-lounge"],
  },
  {
    slug: "sample-gridwork-fit-out",
    kind: "COMPANY",
    displayName: "Gridwork Fit-Out",
    headline: "Commercial and industrial fit-out contractors",
    bio: "We fit out offices, warehouses and food & beverage spaces across west Cairo, with our own site teams and a project manager on every job.",
    specialties: ["Offices", "Industrial", "Restaurants & cafes"],
    areas: ["6th of October", "Sheikh Zayed", "Giza"],
    yearsExperience: 18,
    priceMinPerM2: 2800,
    priceMaxPerM2: 4800,
    cover: "warehouse",
    portfolio: ["warehouse", "office-workspace", "office-meeting"],
  },
];

async function remove() {
  const { count } = await prisma.marketplaceProfile.deleteMany({ where: { slug: { startsWith: "sample-" } } });
  console.log(`Removed ${count} sample profile(s).`);
}

async function add() {
  await remove();
  for (const s of SAMPLES) {
    await prisma.marketplaceProfile.create({
      data: {
        slug: s.slug,
        kind: s.kind,
        displayName: s.displayName,
        headline: s.headline,
        bio: s.bio,
        specialties: s.specialties,
        areas: s.areas,
        yearsExperience: s.yearsExperience,
        priceMinPerM2: s.priceMinPerM2,
        priceMaxPerM2: s.priceMaxPerM2,
        coverUrl: img(s.cover),
        isListed: true,
        reviewStatus: "APPROVED",
        reviewedAt: new Date(),
        listedAt: new Date(),
        portfolio: { create: s.portfolio.map((name, i) => ({ imageUrl: img(name), order: i + 1 })) },
      },
    });
    console.log(`Added ${s.displayName} (/engineers/${s.slug})`);
  }
}

const cmd = process.argv[2];
(cmd === "add" ? add() : cmd === "remove" ? remove() : Promise.reject(new Error("Use: add | remove")))
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
