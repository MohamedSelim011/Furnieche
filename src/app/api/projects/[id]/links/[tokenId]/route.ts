import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { syncUser } from "@/lib/sync-user";
import { getProjectAccess, canEdit } from "@/lib/authz";
import { parseVisitorScope } from "@/lib/link-scope";

// PATCH /api/projects/[id]/links/[tokenId] — revoke/restore a link ({ isActive })
// and/or change a visitor link's scopes ({ allFolders, folderIds, showUpdates, allowChat })
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; tokenId: string }> }
) {
  const { id, tokenId } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await syncUser(user);

  const access = await getProjectAccess(user.id, id);
  if (!canEdit(access)) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const { isActive } = body;
  if (isActive !== undefined && typeof isActive !== "boolean") {
    return NextResponse.json({ error: "isActive must be a boolean" }, { status: 400 });
  }

  const existing = await prisma.accessToken.findFirst({ where: { id: tokenId, projectId: id }, select: { type: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const scope = existing.type === "VISITOR" ? await parseVisitorScope(id, body) : {};
  if (isActive === undefined && Object.keys(scope).length === 0) {
    return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  }

  try {
    const link = await prisma.accessToken.update({
      where: { id: tokenId, projectId: id },
      data: { ...(isActive !== undefined && { isActive }), ...scope },
    });
    return NextResponse.json(link);
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
