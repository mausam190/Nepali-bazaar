"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { CustomerOrder } from "@/lib/auth";
import { formatNpr } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";

const orderDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kathmandu" });

export function OrdersView() {
  const [orders, setOrders] = useState<CustomerOrder[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();
  useEffect(() => {
    let previousUser: string | null | undefined;
    const { data: { subscription } } = createClient().auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user.id ?? null;
      if (!currentUser) {
        setOrders(null);
        router.replace("/login?next=%2Faccount%2Forders");
      } else if (previousUser !== undefined && previousUser !== currentUser) {
        setOrders(null);
        setAttempt((value) => value + 1);
      }
      previousUser = currentUser;
    });
    function restore(event: PageTransitionEvent) {
      if (event.persisted) { setOrders(null); setAttempt((value) => value + 1); }
    }
    window.addEventListener("pageshow", restore);
    return () => { subscription.unsubscribe(); window.removeEventListener("pageshow", restore); };
  }, [router]);
  useEffect(() => {
    const controller = new AbortController();
    setOrders(null);
    setError("");
    async function load() {
      try {
        const response = await fetch("/api/account/orders", { cache: "no-store", signal: controller.signal });
        if (response.status === 401) { router.replace("/login?next=%2Faccount%2Forders"); router.refresh(); return; }
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.orders)) throw new Error("Order history unavailable");
        if (!controller.signal.aborted) setOrders(result.orders);
      } catch { if (!controller.signal.aborted) setError("Your orders could not be loaded. Please try again."); }
    }
    void load();
    return () => controller.abort();
  }, [attempt, router]);

  return (
    <section aria-busy={orders === null && !error} className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My orders</h1>
      <p className="mt-3 text-stone-600">Orders placed while logged in to your account.</p>
      {error ? <div role="alert" className="mt-7 rounded-xl bg-red-50 p-5 text-red-700"><p>{error}</p><button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-3 min-h-11 rounded-lg font-semibold underline underline-offset-4">Try again</button></div> : orders === null ? <p role="status" className="mt-8 text-stone-600">Loading your orders…</p> : !orders.length ? <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-7"><p>You haven’t placed any orders with this account yet.</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-900 px-5 py-3 font-medium text-white">Explore the shop</Link></div> : (
        <div className="mt-8 space-y-6">
          {orders.map((order) => (
            <article key={order.id} className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 bg-[#f5f2e9] p-5 sm:p-6">
                <div className="min-w-0"><h2 className="font-semibold">Order <span className="break-all font-mono text-sm">{order.id}</span></h2><p className="mt-2 text-sm text-stone-600"><time dateTime={order.created_at}>{orderDate.format(new Date(order.created_at))}</time></p></div>
                <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold capitalize text-emerald-900">{order.status.replace(/_/g, " ")}</span>
              </div>
              <ul className="divide-y divide-stone-100 px-5 sm:px-6">
                {order.order_items.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-3 py-5"><div className="min-w-0"><h3 className="font-medium">{item.product_name}</h3><p className="mt-1 text-sm text-stone-600">{item.quantity} × {formatNpr(item.unit_price_npr)}</p></div><p className="font-semibold text-emerald-950">{formatNpr(item.quantity * item.unit_price_npr)}</p></li>)}
              </ul>
              <div className="flex flex-wrap justify-between gap-3 border-t border-stone-200 p-5 sm:px-6"><p className="text-sm text-stone-600">Cash on Delivery</p><p className="font-semibold">Total: {formatNpr(order.total_npr)}</p></div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
