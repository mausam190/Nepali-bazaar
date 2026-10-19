"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/app/admin/orders/actions";
import { ORDER_STATUSES } from "@/lib/admin";

export function OrderStatusForm({ id, status }: { id: string; status: string }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const nextStatus = new FormData(event.currentTarget).get("status");
    setPending(true); setError(""); setMessage("");
    try {
      const result = await updateOrderStatus(id, nextStatus);
      if (!result.ok) setError(result.message ?? "Could not update this order.");
      else { setMessage("Order status updated."); router.refresh(); }
    } catch { setError("Could not update this order. Please try again."); }
    finally { setPending(false); }
  }
  return (
    <form onSubmit={submit} aria-busy={pending} className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <label htmlFor="order-status" className="font-semibold">Order status</label>
      <div className="mt-3 flex flex-wrap gap-3"><select id="order-status" key={status} name="status" defaultValue={status} disabled={pending} className="min-h-12 rounded-xl border border-stone-300 bg-white px-4 py-3 capitalize focus:border-emerald-800">{ORDER_STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}</select><button disabled={pending} type="submit" className="min-h-12 rounded-xl bg-emerald-900 px-5 py-3 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50">{pending ? "Saving…" : "Update status"}</button></div>
      {message ? <p role="status" className="mt-3 text-sm text-emerald-900">{message}</p> : null}
      {error ? <p role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
    </form>
  );
}
