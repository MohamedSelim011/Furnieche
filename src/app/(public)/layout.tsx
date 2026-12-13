import Link from "next/link";
import { getViewer } from "@/lib/viewer";
import { getClientProjects } from "@/lib/client-projects";

// Public marketplace — separate from the engineer app: full-width, no app navigation.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  const clientProjects = viewer.kind === "client" ? await getClientProjects(viewer.email, viewer.emailConfirmed) : [];
  const navLink = "px-3 py-2 rounded-lg hover:bg-white whitespace-nowrap";

  return (
    <div className="relative z-0 min-h-screen bg-[#faf8f5] flex flex-col">
      <header className="sticky top-0 z-40 bg-[#faf8f5]/90 backdrop-blur border-b border-gray-200/70">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-2">
          <Link href="/engineers" className="flex items-center gap-2 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" className="w-8 h-8 rounded-lg" />
            <span className="text-lg font-bold text-brand-800 tracking-tight">Furniche</span>
          </Link>
          <nav className="flex-1 flex items-center justify-end gap-1 text-sm font-semibold">
            <Link href="/engineers" className={`${navLink} text-gray-700 hidden sm:block`}>
              Find an engineer
            </Link>
            {viewer.kind === "guest" && (
              <>
                <Link href="/login" className={`${navLink} text-gray-500 hidden md:block`}>For engineers</Link>
                <Link href="/signin" className={`${navLink} text-gray-700`}>Sign in</Link>
                <Link href="/join" className="px-3.5 py-2 rounded-xl bg-brand-600 text-white whitespace-nowrap hover:bg-brand-700">
                  Join free
                </Link>
              </>
            )}
            {viewer.kind === "client" && clientProjects.length > 0 && (
              <Link
                href={clientProjects.length === 1 ? clientProjects[0].portalPath : "/my-projects"}
                className="px-3.5 py-2 rounded-xl bg-brand-600 text-white whitespace-nowrap hover:bg-brand-700"
              >
                {clientProjects.length === 1 ? "My project" : "My projects"}
              </Link>
            )}
            {viewer.kind === "client" && (
              <Link href="/account" className={`${navLink} text-brand-700`}>
                Account
              </Link>
            )}
            {viewer.kind === "engineer" && (
              <Link href="/dashboard" className={`${navLink} text-brand-700`}>
                My dashboard
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-gray-200/70 mt-12">
        <div className="max-w-5xl mx-auto px-4 py-6 text-xs text-gray-500 flex flex-wrap gap-x-4 gap-y-1 justify-between">
          <span>© {new Date().getFullYear()} Furniche · Interior engineers in Cairo</span>
          <span>
            Are you an engineer? <Link href="/register" className="underline">List your business for free</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
