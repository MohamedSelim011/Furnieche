import { redirect } from "next/navigation";
import { BottomNav } from "@/components/layout/bottom-nav";
import { createClient } from "@/lib/supabase/server";
import { isClientUser } from "@/lib/sync-user";

export default async function EngineerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Marketplace customers have their own side of the product
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user && (user.user_metadata?.account_type === "client" || (await isClientUser(user.id)))) {
    redirect("/engineers");
  }

  return (
    <>
      {children}
      <BottomNav />
    </>
  );
}
