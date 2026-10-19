"use client";

import Link from "next/link";
import { useCart } from "@/components/cart-provider";

export function CartLink() {
  const { items, ready } = useCart();
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Link href="/cart" aria-label={`Cart, ${ready ? count : 0} items`} className="relative col-start-2 row-start-1 flex min-h-11 min-w-14 items-center justify-center gap-1 rounded-xl border border-stone-200 px-2 text-emerald-950 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800 md:col-start-3">
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h2l2.5 12h11l2-8H6" /><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
      <span className="text-xs font-bold" aria-live="polite">{ready ? count : 0}</span>
    </Link>
  );
}
