import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeAuthDestination } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const next = safeAuthDestination(params.get("next"));
  const client = await createClient();
  let verified = false;
  try {
    const code = params.get("code");
    const tokenHash = params.get("token_hash");
    if (code) {
      const { error } = await client.auth.exchangeCodeForSession(code);
      verified = !error;
    } else if (tokenHash && ["email", "signup"].includes(params.get("type") ?? "")) {
      // Supports confirmation templates using TokenHash, including links opened
      // in a different browser from the signup form. No social login is added.
      const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: "email" });
      verified = !error;
    }
  } catch { /* Show a safe error; never echo confirmation codes or auth errors. */ }
  const destination = verified ? next : `/login?error=confirmation&next=${encodeURIComponent(next)}`;
  return NextResponse.redirect(new URL(destination, request.url), { headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" } });
}
