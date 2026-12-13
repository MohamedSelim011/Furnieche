import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { syncUser } from "@/lib/sync-user";

export type Viewer =
  | { kind: "guest" }
  | { kind: "client"; userId: string; name: string | null; email: string | null; emailConfirmed: boolean }
  | { kind: "engineer"; userId: string; name: string | null };

/** Who is looking at a public marketplace page. */
export async function getViewer(): Promise<Viewer> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { kind: "guest" };

  await syncUser(user);
  const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true, name: true } });
  if (!dbUser) return { kind: "guest" };
  return dbUser.role === "CLIENT"
    ? { kind: "client", userId: user.id, name: dbUser.name, email: user.email ?? null, emailConfirmed: Boolean(user.email_confirmed_at) }
    : { kind: "engineer", userId: user.id, name: dbUser.name };
}

/** Only allow returning to pages on this site after sign-in. */
export function safeNext(next: string | null | undefined, fallback = "/engineers"): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
