import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { syncUser } from "@/lib/sync-user";
import { PROFILE_LIMITS, missingForListing } from "@/lib/marketplace";
import { getProfileTarget, portfolioCandidatesWhere, profileWhere } from "@/lib/marketplace-server";

async function resolve(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  await syncUser(user);
  const target = await getProfileTarget(user.id, req.nextUrl.searchParams.get("for") === "company" ? "company" : "me");
  return target;
}

// GET /api/marketplace/portfolio?for=me|company — project photos available to pick from
export async function GET(req: NextRequest) {
  const target = await resolve(req);
  if (!target) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const files = await prisma.projectFile.findMany({
    where: portfolioCandidatesWhere(target),
    select: { id: true, name: true, url: true, folder: { select: { project: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  return NextResponse.json({
    candidates: files.map((f) => ({ id: f.id, name: f.name, url: f.url, projectName: f.folder.project.name })),
  });
}

// PUT /api/marketplace/portfolio?for=me|company — { items: [{ fileId, caption }] } in display order
export async function PUT(req: NextRequest) {
  const target = await resolve(req);
  if (!target) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const profile = await prisma.marketplaceProfile.findFirst({ where: profileWhere(target) });
  if (!profile) return NextResponse.json({ error: "Save your profile details first" }, { status: 400 });

  const body = await req.json().catch(() => null);
  const raw: unknown[] = Array.isArray(body?.items) ? body.items : [];
  const items = raw
    .filter((i): i is { fileId: string; caption?: string } => typeof (i as { fileId?: unknown })?.fileId === "string")
    .slice(0, PROFILE_LIMITS.portfolioMax);

  // Only photos from this owner's own projects are allowed
  const files = await prisma.projectFile.findMany({
    where: { ...portfolioCandidatesWhere(target), id: { in: items.map((i) => i.fileId) } },
    select: { id: true, url: true },
  });
  const urlById = new Map(files.map((f) => [f.id, f.url]));
  if (urlById.size !== new Set(items.map((i) => i.fileId)).size) {
    return NextResponse.json({ error: "Some photos aren't from your projects" }, { status: 400 });
  }

  await prisma.$transaction([
    prisma.portfolioItem.deleteMany({ where: { profileId: profile.id } }),
    prisma.portfolioItem.createMany({
      data: items.map((i, index) => ({
        profileId: profile.id,
        fileId: i.fileId,
        imageUrl: urlById.get(i.fileId)!,
        caption: typeof i.caption === "string" ? i.caption.trim().slice(0, PROFILE_LIMITS.caption) || null : null,
        order: index + 1,
      })),
    }),
  ]);

  const missing = missingForListing({ ...profile, portfolioCount: items.length });
  if (profile.isListed && missing.length > 0) {
    await prisma.marketplaceProfile.update({ where: { id: profile.id }, data: { isListed: false } });
  }

  const portfolio = await prisma.portfolioItem.findMany({ where: { profileId: profile.id }, orderBy: { order: "asc" } });
  return NextResponse.json({ portfolio, missing, isListed: profile.isListed && missing.length === 0 });
}
