import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { isPlatformAdmin } from "@/lib/platform-admin";

// PATCH /api/admin/marketplace/[id] — { decision: "APPROVED" | "REJECTED", note? }
// Furniche platform admins only.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isPlatformAdmin(user)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { id } = await params;
  const { decision, note } = await req.json().catch(() => ({}));
  if (decision !== "APPROVED" && decision !== "REJECTED") {
    return NextResponse.json({ error: "Invalid decision" }, { status: 400 });
  }
  const reviewNote = typeof note === "string" ? note.trim().slice(0, 500) || null : null;
  if (decision === "REJECTED" && !reviewNote) {
    return NextResponse.json({ error: "Tell the engineer what to change" }, { status: 400 });
  }

  const exists = await prisma.marketplaceProfile.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  const profile = await prisma.marketplaceProfile.update({
    where: { id },
    data: { reviewStatus: decision, reviewNote: decision === "APPROVED" ? null : reviewNote, reviewedAt: new Date() },
    select: { id: true, reviewStatus: true, reviewNote: true, reviewedAt: true },
  });
  return NextResponse.json(profile);
}
