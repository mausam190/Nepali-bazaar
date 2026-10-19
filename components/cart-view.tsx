"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { useCart } from "@/components/cart-provider";
import { ProductImage } from "@/components/product-image";
import { getCartDetails, MAX_QUANTITY, type CartProduct } from "@/lib/cart";
import { formatNpr } from "@/lib/format";

export function CartView({ products }: { products: CartProduct[] }) {
  const { items, ready, storageUnavailable, remove, setQuantity } = useCart();
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const { lines, total, unavailable } = getCartDetails(items, products);
  return (
    <section className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your cart</h1>
      {storageUnavailable ? <p role="status" className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your browser cannot save this cart. Keep this tab open until you finish shopping.</p> : null}
      {!ready ? <p className="mt-6" role="status">Loading your cart…</p> : !items.length ? (
        <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-8"><p className="mb-5 text-stone-600">Your cart is empty.</p><Link href="/" className="inline-flex min-h-11 items-center rounded-xl bg-emerald-900 px-5 py-3 font-medium text-white">Explore the shop</Link></div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <ul className="space-y-4">
            {lines.map(({ productId, quantity, product }) => (
              <li key={productId} className="flex gap-4 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
                {product ? <div className="w-20 shrink-0 self-start overflow-hidden rounded-xl sm:w-28"><ProductImage src={product.image_url} name={product.name} sizes="(max-width: 639px) 80px, 112px" /></div> : null}
                <div className="min-w-0 flex-1">
                  {product ? <Link href={`/product/${product.slug}`} className="font-semibold leading-6 text-stone-900 hover:underline">{product.name}</Link> : <h2 className="font-semibold">Product no longer available</h2>}
                  {product ? <p className="mt-1 text-sm text-stone-600">{formatNpr(product.price_npr)} each</p> : null}
                  {!product || product.stock < quantity ? <p className="mt-2 text-sm font-medium text-red-700" role="status">{!product || product.stock === 0 ? "Unavailable. Remove this item to continue." : `Only ${product.stock} available. Reduce the quantity to continue.`}</p> : null}
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <label htmlFor={`quantity-${productId}`} className="text-sm">Quantity</label>
                    <input id={`quantity-${productId}`} aria-label={`Quantity for ${product?.name ?? "unavailable product"}`} type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} step={1} value={quantity} onChange={(event) => setQuantity(productId, event.target.valueAsNumber)} className="min-h-11 w-20 rounded-lg border border-stone-300 px-3 text-base focus:outline-2 focus:outline-emerald-800" />
                    <button type="button" onClick={() => remove(productId)} aria-label={`Remove ${product?.name ?? "unavailable product"}`} className="min-h-11 rounded-lg px-2 text-sm text-red-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-red-700">Remove</button>
                  </div>
                  {product ? <p className="mt-3 font-semibold text-emerald-950">{formatNpr(product.price_npr * quantity)}</p> : null}
                </div>
              </li>
            ))}
          </ul>
          <aside className="h-fit rounded-2xl border border-stone-200 bg-[#f5f2e9] p-6">
            <h2 className="text-lg font-semibold">Order summary</h2>
            <div aria-live="polite" aria-atomic="true" className="my-5 flex flex-wrap justify-between gap-4 font-semibold"><span>Total</span><span>{formatNpr(total)}</span></div>
            <p className="mb-5 text-sm leading-6 text-stone-600">Pay cash on delivery. Prices and availability are checked again when you place your order.</p>
            {unavailable ? <p className="rounded-xl bg-white p-3 text-sm text-red-700" role="alert">Update unavailable items before checking out.</p> : <Link href="/checkout" className="flex min-h-12 items-center justify-center rounded-xl bg-emerald-900 px-4 py-3 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">Continue to checkout</Link>}
            <button type="button" disabled={refreshing} aria-busy={refreshing} onClick={() => startRefresh(() => router.refresh())} className="mt-3 min-h-11 w-full rounded-lg text-sm text-emerald-900 underline underline-offset-4 disabled:opacity-60">{refreshing ? "Refreshing availability…" : "Refresh availability"}</button>
          </aside>
        </div>
      )}
    </section>
  );
}
