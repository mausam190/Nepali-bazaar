import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { RECEIPT_COOKIE } from "@/lib/checkout-receipt";

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") && request.headers.get("origin") !== request.nextUrl.origin) return NextResponse.json({ message: "Invalid request origin." }, { status: 403 });
  try {
    const client = await createClient();
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error && !isAuthSessionMissingError(error)) return NextResponse.json({ message: "Could not log out. Please try again." }, { status: 503 });
    const response = NextResponse.json({ success: true }, { headers: { "Cache-Control": "private, no-store" } });
    response.cookies.delete(RECEIPT_COOKIE);
    return response;
  } catch { return NextResponse.json({ message: "Could not log out. Please try again." }, { status: 503 }); }
}
