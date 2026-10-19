import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { UUID_PATTERN } from "@/lib/cart";
import { canReadReceipt, RECEIPT_COOKIE } from "@/lib/checkout-receipt";
import { createAdminClient } from "@/lib/supabase/server";
import { formatNpr } from "@/lib/format";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Order received", "Your Nepal Bazaar order has been received. View your order number and cash on delivery total.", false);

export default async function OrderSuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Suspense key={id} fallback={<PageLoading label="Loading your order receipt…" />}><ReceiptContent id={id} /></Suspense>;
}

async function ReceiptContent({ id }: { id: string }) {
  const cookieStore = await cookies();
  // An order UUID alone never grants access to a guest's receipt or private data.
  if (!UUID_PATTERN.test(id) || !canReadReceipt(id, cookieStore.get(RECEIPT_COOKIE)?.value)) notFound();
  const { data: order, error } = await createAdminClient().from("orders").select("id, total_npr, payment_method").eq("id", id).maybeSingle();
  if (error) throw new Error("Your order receipt could not be loaded. Please refresh this page.");
  if (!order) notFound();
  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6 sm:py-20">
      <div className="rounded-3xl border border-emerald-900/15 bg-white p-6 sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-800">Order received</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Thank you for your order.</h1>
        <p className="mt-4 leading-7 text-stone-600">Your order has been placed. Please have cash ready when it arrives.</p>
        <dl className="my-7 space-y-5 border-y border-stone-200 py-6">
          <div><dt className="text-sm text-stone-600">Order number</dt><dd className="mt-1 break-all font-mono text-sm">{order.id}</dd></div>
          <div><dt className="text-sm text-stone-600">Payment method</dt><dd className="mt-1 font-semibold">Cash on Delivery</dd></div>
          <div><dt className="text-sm text-stone-600">Total to pay</dt><dd className="mt-1 text-2xl font-semibold text-emerald-950">{formatNpr(order.total_npr)}</dd></div>
        </dl>
        <Link href="/" className="inline-flex min-h-12 items-center justify-center rounded-xl bg-emerald-900 px-6 py-3 font-semibold text-white hover:bg-emerald-800">Continue shopping</Link>
      </div>
    </section>
  );
}
