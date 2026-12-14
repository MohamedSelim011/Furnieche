import { prisma } from "@/lib/prisma";
import type { ChatMessage } from "@/lib/chat";

/** What a portal link may see. OWNER links see everything; VISITOR links follow the scopes the engineer picked. */
export type PortalScope = {
  owner: boolean;
  wallet: boolean;
  updates: boolean;
  chat: boolean;
  /** Main (root) folder ids the link may open, or ALL */
  folders: "ALL" | Set<string>;
};

type ScopeFields = {
  type: "OWNER" | "VISITOR";
  allFolders: boolean;
  folderIds: string[];
  showUpdates: boolean;
  allowChat: boolean;
};

export function portalScope(t: ScopeFields): PortalScope {
  if (t.type === "OWNER") return { owner: true, wallet: true, updates: true, chat: true, folders: "ALL" };
  return {
    owner: false,
    wallet: false,
    updates: t.showUpdates,
    chat: t.allowChat,
    folders: t.allFolders ? "ALL" : new Set(t.folderIds),
  };
}

export function isRootFolderVisible(scope: PortalScope, rootFolderId: string) {
  return scope.folders === "ALL" || scope.folders.has(rootFolderId);
}

/**
 * Checks for individual folders, files and updates under a link's scope.
 * Updates without a folder are project-wide and follow the "updates" switch only.
 */
export async function portalVisibility(projectId: string, scope: PortalScope) {
  if (scope.folders === "ALL" && scope.updates) {
    return {
      folderOk: (_folderId: string | null | undefined) => true,
      updateOk: (_updateId: string) => true,
      fileOk: async (_fileId: string) => true,
    };
  }

  const [folders, updates] = await Promise.all([
    prisma.projectFolder.findMany({ where: { projectId }, select: { id: true, parentId: true } }),
    prisma.projectUpdate.findMany({ where: { projectId }, select: { id: true, folderId: true } }),
  ]);
  const parentOf = new Map(folders.map((f) => [f.id, f.parentId]));
  const rootOf = (id: string) => {
    let cur = id;
    for (let i = 0; i < 10; i++) {
      const p = parentOf.get(cur);
      if (!p) break;
      cur = p;
    }
    return cur;
  };
  const folderOk = (folderId: string | null | undefined) =>
    !!folderId && parentOf.has(folderId) && isRootFolderVisible(scope, rootOf(folderId));
  const updateFolder = new Map(updates.map((u) => [u.id, u.folderId]));
  const updateOk = (updateId: string) => {
    if (!scope.updates || !updateFolder.has(updateId)) return false;
    const folderId = updateFolder.get(updateId);
    return folderId == null || folderOk(folderId);
  };
  const fileOk = async (fileId: string) => {
    const file = await prisma.projectFile.findUnique({ where: { id: fileId }, select: { folderId: true } });
    return folderOk(file?.folderId);
  };
  return { folderOk, updateOk, fileOk };
}

/** Drops chat messages about photos, files or updates the link can't see. */
export async function filterChatForScope(projectId: string, scope: PortalScope, messages: ChatMessage[]) {
  if (scope.folders === "ALL" && scope.updates) return messages;
  const { folderOk, updateOk } = await portalVisibility(projectId, scope);

  const editFileIds = messages.flatMap((m) => (m.context?.kind === "edit" ? [m.context.fileId] : []));
  const editFiles = editFileIds.length
    ? await prisma.projectFile.findMany({ where: { id: { in: editFileIds } }, select: { id: true, folderId: true } })
    : [];
  const folderOfFile = new Map(editFiles.map((f) => [f.id, f.folderId]));

  return messages.filter((m) => {
    const c = m.context;
    if (!c) return true;
    if (c.kind === "file") return folderOk(c.folderId);
    if (c.kind === "update") return updateOk(c.id);
    return folderOk(folderOfFile.get(c.fileId));
  });
}
