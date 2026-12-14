import { prisma } from "@/lib/prisma";

export type VisitorScopeInput = {
  allFolders?: unknown;
  folderIds?: unknown;
  showUpdates?: unknown;
  allowChat?: unknown;
};

/**
 * Validates visitor-link scopes from a request body. Only fields that are
 * present are returned, so a partial PATCH leaves the others unchanged.
 * Folder ids must be main (root) folders of this project.
 */
export async function parseVisitorScope(projectId: string, body: VisitorScopeInput) {
  const data: { allFolders?: boolean; folderIds?: string[]; showUpdates?: boolean; allowChat?: boolean } = {};
  if (typeof body.allFolders === "boolean") data.allFolders = body.allFolders;
  if (typeof body.showUpdates === "boolean") data.showUpdates = body.showUpdates;
  if (typeof body.allowChat === "boolean") data.allowChat = body.allowChat;
  if (Array.isArray(body.folderIds)) {
    const ids = body.folderIds.filter((x): x is string => typeof x === "string");
    const roots = await prisma.projectFolder.findMany({
      where: { id: { in: ids }, projectId, parentId: null },
      select: { id: true },
    });
    data.folderIds = roots.map((r) => r.id);
  }
  return data;
}
