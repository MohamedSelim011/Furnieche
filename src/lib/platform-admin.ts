// Server-side only. Furniche staff who review marketplace profiles. Not the same as a company
// ADMIN (who manages their own team). Override with PLATFORM_ADMIN_EMAILS
// (comma-separated) in the environment.
const DEFAULT_ADMINS = ["mohamedo.selim@gmail.com"];

function adminEmails(): string[] {
  const fromEnv = process.env.PLATFORM_ADMIN_EMAILS?.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_ADMINS;
}

/** True only for a signed-in user with a confirmed email on the admin list. */
export function isPlatformAdmin(user: { email?: string | null; email_confirmed_at?: string | null } | null | undefined) {
  if (!user?.email || !user.email_confirmed_at) return false;
  return adminEmails().includes(user.email.toLowerCase());
}
