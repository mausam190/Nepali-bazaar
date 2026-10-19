import { NextRequest, NextResponse } from "next/server";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { validateCheckout } from "@/lib/checkout";
import { createReceipt, RECEIPT_COOKIE, RECEIPT_MAX_AGE } from "@/lib/checkout-receipt";

export const runtime = "nodejs";
const MAX_BODY_BYTES = 16_384;

async function readBody(request: NextRequest): Promise<unknown> {
  if (!request.body) throw new Error("EMPTY_BODY");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) { await reader.cancel(); throw new Error("BODY_TOO_LARGE"); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== request.nextUrl.origin) return NextResponse.json({ message: "Submit checkout from this shop." }, { status: 403 });
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) return NextResponse.json({ message: "Send a JSON checkout request." }, { status: 415 });
  let body: unknown;
  try { body = await readBody(request); }
  catch (error) { return NextResponse.json({ message: "Invalid checkout request." }, { status: error instanceof Error && error.message === "BODY_TOO_LARGE" ? 413 : 400 }); }
  const validation = validateCheckout(body);
  if (!validation.ok) return NextResponse.json({ message: "Check your delivery details and cart.", errors: validation.errors }, { status: 400 });

  const { requestId, customer, items } = validation.value;
  try {
    const sessionClient = await createClient();
    const { data: { user }, error: authError } = await sessionClient.auth.getUser();
    if (authError && !isAuthSessionMissingError(authError)) {
      const unavailable = !authError.status || authError.status >= 500;
      return NextResponse.json({ message: unavailable ? "Could not verify your session. Please try again." : "Your session has expired. Log in again, or log out to continue as a guest." }, { status: unavailable ? 503 : 401 });
    }
    // The RPC re-fetches and locks products, computes totals, and commits all
    // order rows and stock changes in one transaction. No browser prices enter it.
    const { data, error } = await createAdminClient().rpc("place_cod_order", {
      p_order_id: requestId, p_customer_name: customer.name, p_phone: customer.phone,
      p_address: customer.address, p_district: customer.district,
      p_items: items.map((item) => ({ product_id: item.productId, quantity: item.quantity })),
      // Only the verified session supplies identity. Ignore browser user_id.
      p_user_id: user?.id ?? null,
    });
    if (error) {
      const messages: Record<string, string> = {
        OUT_OF_STOCK: "Some items no longer have enough stock. Update your cart and try again.",
        PRODUCT_UNAVAILABLE: "A product is no longer available. Remove it from your cart and try again.",
        CHECKOUT_CONFLICT: "This checkout attempt was already used for a different order. Refresh checkout and try again.",
        TOTAL_TOO_LARGE: "This order is too large. Reduce the quantities and try again.",
      };
      if (messages[error.message]) return NextResponse.json({ message: messages[error.message] }, { status: error.message === "TOTAL_TOO_LARGE" ? 400 : 409 });
      console.error("Checkout database request failed", { code: error.code });
      return NextResponse.json({ message: "Checkout is temporarily unavailable. Your cart is saved; please try again." }, { status: 503 });
    }
    if (!data || data.order_id !== requestId || !Number.isInteger(data.total_npr)) throw new Error("Invalid order result");
    const response = NextResponse.json({ orderId: data.order_id }, { headers: { "Cache-Control": "no-store" } });
    response.cookies.set(RECEIPT_COOKIE, createReceipt(data.order_id), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: RECEIPT_MAX_AGE });
    return response;
  } catch {
    console.error("Checkout could not complete; check server configuration and connectivity.");
    return NextResponse.json({ message: "Checkout is temporarily unavailable. Your cart is saved; please try again." }, { status: 503 });
  }
}
