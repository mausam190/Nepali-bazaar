import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-server";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";
import { ID_PATTERN } from "@/lib/admin";
import { formatNpr } from "@/lib/format";
import { OrderStatusForm } from "@/components/admin/order-status-form";

const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });

export const metadata = pageMetadata("Order details", "Review delivery details, ordered items and the status of a Nepal Bazaar order.", false);

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense key={(await params).id} fallback={<PageLoading label="Loading order details…" />}><OrderContent params={params} /></Suspense>;
}

async function OrderContent({ params }: { params: Promise<{ id: string }> }) {
  const client = await requireAdmin();
  const { id } = await params;
  if (!ID_PATTERN.test(id)) notFound();
  const { data: order, error } = await client.from("orders")
    .select("id, customer_name, phone, address, district, status, total_npr, created_at, order_items(id, product_name, unit_price_npr, quantity)").eq("id", id).maybeSingle();
  if (error) throw new Error("Could not load order.");
  if (!order) notFound();
  return <section className="max-w-4xl">
    <Link href="/admin/orders" className="text-sm text-emerald-900 underline underline-offset-4">Back to orders</Link>
    <h1 className="mt-5 text-3xl font-semibold tracking-tight">Order details</h1><p className="mt-3 break-all font-mono text-sm text-stone-600">{order.id}</p><p className="mt-2 text-sm text-stone-600"><time dateTime={order.created_at}>{date.format(new Date(order.created_at))}</time></p>
    <div className="mt-7 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"><h2 className="text-lg font-semibold">Delivery details</h2><dl className="mt-4 grid gap-x-8 gap-y-4 sm:grid-cols-2"><div><dt className="text-sm text-stone-500">Customer</dt><dd className="mt-1 break-words">{order.customer_name}</dd></div><div><dt className="text-sm text-stone-500">Phone</dt><dd className="mt-1">{order.phone}</dd></div><div><dt className="text-sm text-stone-500">Address</dt><dd className="mt-1 whitespace-pre-line break-words">{order.address}</dd></div><div><dt className="text-sm text-stone-500">District</dt><dd className="mt-1 break-words">{order.district}</dd></div></dl></div>
    <div className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white"><h2 className="px-5 pt-5 text-lg font-semibold sm:px-6">Items</h2><ul className="divide-y divide-stone-100 px-5 sm:px-6">{order.order_items.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-3 py-5"><div className="min-w-0"><h3 className="break-words font-medium">{item.product_name}</h3><p className="mt-1 text-sm text-stone-600">{item.quantity} × {formatNpr(item.unit_price_npr)}</p></div><p className="font-semibold">{formatNpr(item.quantity * item.unit_price_npr)}</p></li>)}</ul><div className="flex flex-wrap justify-between gap-3 border-t border-stone-200 p-5 sm:px-6"><p className="text-sm text-stone-600">Cash on Delivery</p><p className="font-semibold">Total: {formatNpr(order.total_npr)}</p></div></div>
    <OrderStatusForm id={id} status={order.status} />
  </section>;
}
