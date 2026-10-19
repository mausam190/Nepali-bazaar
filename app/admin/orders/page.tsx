import Link from "next/link";
import { requireAdmin } from "@/lib/admin-server";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";
import { formatNpr } from "@/lib/format";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });

export const metadata = pageMetadata("Customer orders", "View Nepal Bazaar customer and guest orders, newest first.", false);

export default function OrdersPage() {
  return <Suspense fallback={<PageLoading label="Loading orders…" />}><OrdersContent /></Suspense>;
}

async function OrdersContent() {
  const client = await requireAdmin();
  const { data, error } = await client.from("orders").select("id, customer_name, district, status, total_npr, created_at")
    .order("created_at", { ascending: false }).order("id");
  if (error) throw new Error("Could not load orders.");
  return <section><h1 className="text-3xl font-semibold tracking-tight">Orders</h1><p className="mt-3 text-stone-600">All customer and guest orders, newest first.</p>
    {!data.length ? <p className="mt-7 rounded-xl border border-stone-200 p-6">No orders yet.</p> : <div className="mt-7 space-y-4">{data.map((order) => <article key={order.id} className="flex flex-wrap items-start justify-between gap-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <div className="min-w-0 flex-1 basis-64"><Link href={`/admin/orders/${order.id}`} className="break-all font-mono text-sm font-semibold text-emerald-950 underline underline-offset-4">Order {order.id}</Link><h2 className="mt-3 font-semibold">{order.customer_name}</h2><p className="mt-1 text-sm text-stone-600">{order.district} · <time dateTime={order.created_at}>{date.format(new Date(order.created_at))}</time></p></div>
      <div><p className="font-semibold">{formatNpr(order.total_npr)}</p><p className="mt-2 text-sm capitalize text-emerald-900">{order.status}</p><Link href={`/admin/orders/${order.id}`} className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 text-sm font-medium">View details</Link></div>
    </article>)}</div>}
  </section>;
}
