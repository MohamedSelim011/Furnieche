import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { syncUser } from "@/lib/sync-user";
import { CAIRO_AREAS } from "@/lib/marketplace";

// PATCH /api/client/profile — a marketplace customer updates their details
export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await syncUser(user);

  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true } });
  if (dbUser?.role !== "CLIENT") return NextResponse.json({ error: "Not a client account" }, { status: 403 });

  const b = await req.json().catch(() => ({}));
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 80) : "";
  const phone = typeof b.phone === "string" ? b.phone.trim().slice(0, 20) : "";
  const area = CAIRO_AREAS.find((a) => a === b.area);
  const address = typeof b.address === "string" ? b.address.trim().slice(0, 200) || null : null;

  if (!name) return NextResponse.json({ error: "Enter your name" }, { status: 400 });
  if (!/^[+\d][\d\s-]{6,}$/.test(phone)) return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 });
  if (!area) return NextResponse.json({ error: "Choose your area" }, { status: 400 });

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { name } }),
    prisma.clientProfile.upsert({
      where: { userId: user.id },
      update: { phone, area, address },
      create: { userId: user.id, phone, area, address },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
