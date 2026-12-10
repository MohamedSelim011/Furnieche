import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getViewer } from "@/lib/viewer";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "My account | Furniche", robots: { index: false } };

export default async function AccountPage() {
  const viewer = await getViewer();
  if (viewer.kind === "guest") redirect("/signin?next=/account");
  if (viewer.kind === "engineer") redirect("/settings");

  const user = await prisma.user.findUnique({
    where: { id: viewer.userId },
    select: { name: true, email: true, clientProfile: true },
  });
  if (!user) redirect("/signin?next=/account");

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-gray-900">My account</h1>
      <p className="text-sm text-gray-500 mt-1 mb-6">{user.email}</p>
      <AccountForm
        initial={{
          name: user.name ?? "",
          phone: user.clientProfile?.phone ?? "",
          area: user.clientProfile?.area ?? "",
          address: user.clientProfile?.address ?? "",
        }}
      />
    </div>
  );
}
