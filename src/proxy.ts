import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { CLIENT_COOKIE_NAME, CLIENT_SESSION_DAYS } from "@/lib/constants";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Public routes — no auth required
  const isPublic =
    pathname.startsWith("/login") ||
    pathname.startsWith("/register") ||
    pathname.startsWith("/forgot-password") ||
    pathname === "/pricing" ||
    // Team invite links are opened before the invitee has an account;
    // accepting (POST) still checks sign-in inside the route
    pathname.startsWith("/invite/") ||
    pathname.startsWith("/api/invites/") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/portal/") ||
    // Client portal APIs authenticate with the portal token, not a login
    pathname.startsWith("/api/portal/") ||
    // Resized project photos (same exposure as the public storage URLs they come from)
    pathname.startsWith("/api/img/") ||
    // Public marketplace + customer accounts (pages check sign-in themselves)
    pathname === "/engineers" ||
    pathname === "/join" ||
    pathname === "/signin" ||
    pathname === "/account" ||
    pathname === "/my-projects" ||
    pathname.startsWith("/engineers/") ||
    // Service-to-service callbacks; authenticated by a shared token in the route
    pathname.startsWith("/api/internal/") ||
    pathname === "/";

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // The homepage itself decides where signed-in users go (dashboard, project or marketplace)
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  // Set persistent portal session cookie when client visits their portal link
  const portalMatch = pathname.match(/^\/portal\/([^/]+)/);
  if (portalMatch) {
    const portalToken = portalMatch[1];
    supabaseResponse.cookies.set(CLIENT_COOKIE_NAME, portalToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: CLIENT_SESSION_DAYS * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
