"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart-provider";
import { MAX_CART_ITEMS, MAX_QUANTITY } from "@/lib/cart";

export function AddToCartButton({ productId, stock }: { productId: string; stock: number }) {
  const { items, ready, add } = useCart();
  const [added, setAdded] = useState(false);
  const quantity = items.find((item) => item.productId === productId)?.quantity ?? 0;
  const atLimit = quantity >= Math.min(stock, MAX_QUANTITY) || (!quantity && items.length >= MAX_CART_ITEMS);
  return (
    <div>
      <button type="button" disabled={!ready || stock < 1 || atLimit} onClick={() => { add(productId, stock); setAdded(true); }} className="min-h-12 w-full rounded-xl bg-emerald-900 px-6 py-3 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
        {stock < 1 ? "Out of stock" : atLimit ? "Cart limit reached" : "Add to cart"}
      </button>
      <p className="mt-3 text-center text-sm text-stone-600" role="status">{added ? <>Added to your cart. <Link href="/cart" className="text-emerald-900 underline underline-offset-4">View cart</Link></> : "Pay cash when your order arrives."}</p>
    </div>
  );
}
