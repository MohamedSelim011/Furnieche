import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, FolderOpen, MapPin } from "lucide-react";
import { getViewer } from "@/lib/viewer";
import { getClientProjects } from "@/lib/client-projects";
import { imgUrl } from "@/lib/img";
import { SmartImg } from "@/components/smart-img";

export const metadata: Metadata = { title: "My projects | Furniche", robots: { index: false } };

const STATUS_LABEL: Record<string, string> = { ACTIVE: "In progress", ON_HOLD: "On hold", DELAYED: "Delayed" };

export default async function MyProjectsPage() {
  const viewer = await getViewer();
  if (viewer.kind === "guest") redirect("/signin?next=/my-projects");
  if (viewer.kind === "engineer") redirect("/dashboard");

  const projects = await getClientProjects(viewer.email, viewer.emailConfirmed);

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">My projects</h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">Follow progress, photos and chat with your engineer.</p>

      {projects.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 text-center">
          <FolderOpen size={28} className="text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-800">No active projects</p>
          <p className="text-sm text-gray-500 mt-1">
            When an engineer starts a project with your email, it will show up here.
          </p>
          <Link href="/engineers" className="inline-block mt-4 rounded-xl bg-brand-600 text-white px-4 py-2 text-sm font-semibold">
            Find an engineer
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {projects.map((p) => (
            <Link
              key={p.id}
              href={p.portalPath}
              className="flex items-center gap-3 bg-white rounded-2xl border border-gray-100 shadow-sm p-3 hover:shadow-md transition-shadow"
            >
              {p.coverUrl ? (
                <SmartImg src={imgUrl("cover", p.id, 320, p.coverUrl)} className="w-20 h-16 rounded-xl shrink-0" />
              ) : (
                <span className="w-20 h-16 rounded-xl bg-brand-50 flex items-center justify-center shrink-0">
                  <FolderOpen size={20} className="text-brand-600" />
                </span>
              )}
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-gray-900 truncate">{p.name}</span>
                {p.location && (
                  <span className="flex items-center gap-1 text-xs text-gray-500 truncate">
                    <MapPin size={11} /> {p.location}
                  </span>
                )}
                <span className="inline-block mt-1 rounded-full bg-brand-50 text-brand-700 px-2 py-0.5 text-[11px] font-semibold">
                  {STATUS_LABEL[p.status] ?? p.status}
                </span>
              </span>
              <ChevronRight size={18} className="text-gray-300" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
