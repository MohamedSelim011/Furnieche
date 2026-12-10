import { prisma } from "@/lib/prisma";
import type { User } from "@supabase/supabase-js";
import { CAIRO_AREAS } from "@/lib/marketplace";

/**
 * Ensures the Supabase auth user exists in our custom users table.
 * Called on any authenticated API action.
 *
 * Marketplace customers sign up with user_metadata.account_type = "client"
 * (plus phone/area/address); they are created with role CLIENT and a
 * ClientProfile. Existing users are never re-typed.
 */
export async function syncUser(authUser: User) {
  const meta = authUser.user_metadata ?? {};
  const isClient = meta.account_type === "client";

  await prisma.user.upsert({
    where: { id: authUser.id },
    update: {
      email: authUser.email ?? "",
    },
    create: {
      id: authUser.id,
      email: authUser.email ?? "",
      name: meta.full_name ?? authUser.email?.split("@")[0] ?? null,
      ...(isClient && { role: "CLIENT" as const }),
    },
  });

  if (isClient) {
    const phone = typeof meta.phone === "string" ? meta.phone.trim().slice(0, 20) : "";
    const area = CAIRO_AREAS.find((a) => a === meta.area) ?? "";
    const address = typeof meta.address === "string" ? meta.address.trim().slice(0, 200) || null : null;
    await prisma.clientProfile.upsert({
      where: { userId: authUser.id },
      update: {},
      create: { userId: authUser.id, phone, area, address },
    });
  }
}

/** True for marketplace customers — they must never use engineer features. */
export async function isClientUser(userId: string): Promise<boolean> {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  return u?.role === "CLIENT";
}
