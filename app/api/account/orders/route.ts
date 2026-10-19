import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { CustomerOrder } from "@/lib/auth";

const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    // Route handlers can persist refreshed session cookies. Keep this read on
    // the verified customer's client so both orders and items remain under RLS.
    const client = await createClient();
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError && !isAuthSessionMissingError(authError) && (!authError.status || authError.status >= 500)) {
      return NextResponse.json({ message: "Could not verify your session. Please try again." }, { status: 503, headers });
    }
    if (authError || !user) return NextResponse.json({ message: "Please log in to see your orders." }, { status: 401, headers });
    const { data, error } = await client.from("orders")
      .select("id, status, total_npr, payment_method, created_at, order_items(id, product_name, unit_price_npr, quantity)")
      .eq("user_id", user.id).order("created_at", { ascending: false }).returns<CustomerOrder[]>();
    if (error) {
      console.error("Order history query failed", { code: error.code });
      return NextResponse.json({ message: "Could not load your orders. Please try again." }, { status: 503, headers });
    }
    return NextResponse.json({ orders: data ?? [] }, { headers });
  } catch { return NextResponse.json({ message: "Could not load your orders. Please try again." }, { status: 503, headers }); }
}
