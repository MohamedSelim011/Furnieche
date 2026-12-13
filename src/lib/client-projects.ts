import { prisma } from "@/lib/prisma";
import { isPortalTokenValid } from "@/lib/authz";

const OPEN_STATUSES = ["ACTIVE", "ON_HOLD", "DELAYED"] as const;

export type ClientProject = {
  id: string;
  name: string;
  status: string;
  coverUrl: string | null;
  location: string | null;
  portalPath: string;
};

/**
 * Projects (still underway) whose client email matches this client account.
 * Only for a CONFIRMED email: otherwise anyone could sign up with someone
 * else's address and open their project portal.
 */
export async function getClientProjects(email: string | null | undefined, emailConfirmed: boolean): Promise<ClientProject[]> {
  if (!email || !emailConfirmed) return [];

  const projects = await prisma.project.findMany({
    where: {
      clientEmail: { equals: email.trim(), mode: "insensitive" },
      status: { in: [...OPEN_STATUSES] },
    },
    select: {
      id: true,
      name: true,
      status: true,
      coverUrl: true,
      location: true,
      updatedAt: true,
      accessTokens: {
        where: { type: "OWNER", isActive: true },
        select: { token: true, isActive: true, expiresAt: true },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return projects.flatMap((p) => {
    const link = p.accessTokens.find((t) => isPortalTokenValid(t));
    return link
      ? [{ id: p.id, name: p.name, status: p.status, coverUrl: p.coverUrl, location: p.location, portalPath: `/portal/${link.token}` }]
      : [];
  });
}
