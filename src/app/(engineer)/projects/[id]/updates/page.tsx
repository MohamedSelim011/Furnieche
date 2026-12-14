import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Plus, ChevronRight, Images, MessageCircle } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { syncUser } from "@/lib/sync-user";
import { cn, formatTime } from "@/lib/utils";
import { imgUrl } from "@/lib/img";
import { SmartImg } from "@/components/smart-img";
import { dayLabel, groupByMonth } from "@/lib/timeline";

async function getProjectUpdates(id: string, userId: string) {
  return prisma.project.findFirst({
    where: { id, OR: [{ engineerId: userId }, { members: { some: { userId } } }] },
    select: {
      id: true,
      name: true,
      updates: {
        where: { isPublished: true },
        include: {
          media: { where: { type: "IMAGE" }, take: 1, select: { id: true, url: true } },
          _count: { select: { media: true, comments: true } },
          folder: { select: { id: true, name: true, parentId: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}

async function getFolder(folderId: string, projectId: string) {
  return prisma.projectFolder.findFirst({
    where: { id: folderId, projectId },
    select: { id: true, name: true, order: true },
  });
}

export default async function UpdatesListPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ folderId?: string }>;
}) {
  const { id } = await params;
  const resolvedSearch = await searchParams;
  const folderId = resolvedSearch?.folderId;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await syncUser(user);

  const [project, folder] = await Promise.all([
    getProjectUpdates(id, user.id),
    folderId ? getFolder(folderId, id) : Promise.resolve(null),
  ]);

  if (!project) notFound();

  // Filter chips: one per folder that has updates
  const chipMap = new Map<string, string>();
  for (const u of project.updates) if (u.folder) chipMap.set(u.folder.id, u.folder.name);
  const chips = [...chipMap].map(([fid, name]) => ({ id: fid, name }));
  const updates = folder ? project.updates.filter((u) => u.folder?.id === folder.id) : project.updates;
  const months = groupByMonth(updates, (u) => u.createdAt);

  const addUpdateHref = folderId
    ? `/projects/${id}/update/new?folderId=${folderId}`
    : `/projects/${id}/update/new`;

  return (
    <PageShell>
      {/* Header */}
      <div className="px-4 pt-12 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href={`/projects/${id}`} className="w-9 h-9 bg-gray-100 rounded-full flex items-center justify-center">
            <ArrowLeft size={18} className="text-gray-600" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">
              Project history
            </h1>
            <p className="text-xs text-gray-400">
              {project.name} · {updates.length} update{updates.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <Link
          href={addUpdateHref}
          className="h-9 px-4 bg-brand-600 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus size={16} /> Update
        </Link>
      </div>

      {/* Folder filters */}
      {chips.length > 1 && (
        <div className="px-4 mb-3 flex gap-2 overflow-x-auto no-scrollbar">
          <Link
            href={`/projects/${id}/updates`}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold",
              !folder ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-gray-200 text-gray-600"
            )}
          >
            All
          </Link>
          {chips.map((c) => (
            <Link
              key={c.id}
              href={`/projects/${id}/updates?folderId=${c.id}`}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold",
                folder?.id === c.id ? "bg-brand-600 border-brand-600 text-white" : "bg-white border-gray-200 text-gray-600"
              )}
            >
              {c.name}
            </Link>
          ))}
        </div>
      )}

      {/* Timeline */}
      <div className="px-4 pb-4">
        {updates.length === 0 ? (
          <Link href={addUpdateHref}>
            <div className="bg-gray-50 border border-dashed border-gray-200 rounded-2xl p-6 text-center">
              <p className="text-sm font-semibold text-gray-500">
                {folder ? `No updates for this folder yet` : "No updates yet"}
              </p>
              <p className="text-xs text-gray-400 mt-1">Tap to post the first update</p>
            </div>
          </Link>
        ) : (
          months.map((month, mi) => (
            <section key={month.key} className="mb-2">
              <p className="py-2 text-xs font-bold uppercase tracking-widest text-gray-500">{month.label}</p>
              {month.items.map((update, index) => {
                const isNewest = mi === 0 && index === 0;
                const isLast = mi === months.length - 1 && index === month.items.length - 1;
                const photo = update.media[0];
                return (
                  <div key={update.id} className="flex gap-3">
                    <div className="flex flex-col items-center pt-4">
                      <div className={cn("w-3 h-3 rounded-full shrink-0", isNewest ? "bg-brand-600" : "bg-gray-300")} />
                      {!isLast && <div className="w-0.5 bg-gray-200 flex-1 my-1" />}
                    </div>
                    <Link
                      href={`/projects/${id}/updates/${update.id}`}
                      className="flex-1 min-w-0 mb-3 flex items-center gap-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-3 active:bg-gray-50"
                    >
                      {photo ? (
                        <SmartImg src={imgUrl("media", photo.id, 160, photo.url)} className="w-14 h-14 rounded-xl shrink-0" />
                      ) : (
                        <div className="w-14 h-14 rounded-xl bg-gray-100 shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-gray-400 font-medium">
                          {dayLabel(update.createdAt)} · {formatTime(update.createdAt)}
                        </p>
                        <p className="font-semibold text-gray-900 text-sm truncate">{update.title}</p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-[11px] text-gray-400">
                          {update.folder && <span className="text-gray-500 font-semibold">{update.folder.name}</span>}
                          {update.category && <span className="uppercase tracking-wide text-brand-600 font-bold">{update.category}</span>}
                          {update._count.media > 0 && (
                            <span className="flex items-center gap-0.5"><Images size={11} /> {update._count.media}</span>
                          )}
                          {update._count.comments > 0 && (
                            <span className="flex items-center gap-0.5"><MessageCircle size={11} /> {update._count.comments}</span>
                          )}
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-gray-300 shrink-0" />
                    </Link>
                  </div>
                );
              })}
            </section>
          ))
        )}
      </div>
    </PageShell>
  );
}
