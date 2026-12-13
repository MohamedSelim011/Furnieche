import { redirect } from "next/navigation";
import { getViewer } from "@/lib/viewer";
import { getClientProjects } from "@/lib/client-projects";

// Homepage: guests and clients without a project see the marketplace; a client
// with a project underway goes straight to it; engineers go to their dashboard.
export default async function RootPage() {
  const viewer = await getViewer();

  if (viewer.kind === "engineer") redirect("/dashboard");

  if (viewer.kind === "client") {
    const projects = await getClientProjects(viewer.email, viewer.emailConfirmed);
    if (projects.length === 1) redirect(projects[0].portalPath);
    if (projects.length > 1) redirect("/my-projects");
  }

  redirect("/engineers");
}
