import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function protectAdmin(request: NextRequest) {
  let response = NextResponse.next({ request });
  const redirectTo = (path: string) => {
    // Action fetches follow Location before the router can handle it. Use the
    // Next.js action redirect transport for POSTs, and HTTP redirects for visits.
    // Destinations are fixed local paths, never reflected request headers.
    const redirect = request.method === "POST" && request.headers.has("next-action")
      ? new NextResponse(null, { status: 303, headers: { "x-action-redirect": `${path};replace` } })
      : NextResponse.redirect(new URL(path, request.url), 303);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  };
  try {
    const client = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      {
        global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(values) {
            values.forEach(({ name, value }) => request.cookies.set(name, value));
            const previousCookies = response.cookies.getAll();
            response = NextResponse.next({ request });
            previousCookies.forEach((cookie) => response.cookies.set(cookie));
            values.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          },
        },
      },
    );
    // Verify the session remotely and read the current database role on every
    // request. Editable user metadata and stale JWT role claims are not roles.
    const { data: { user }, error } = await client.auth.getUser();
    if (error || !user) return redirectTo("/login?next=%2Fadmin");
    const { data: profile, error: profileError } = await client.from("profiles")
      .select("is_admin").eq("id", user.id).maybeSingle();
    if (profileError || profile?.is_admin !== true) return redirectTo("/");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } catch {
    // Fail closed if authentication or role lookup is unavailable.
    return redirectTo("/login?next=%2Fadmin");
  }
}
