"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { useCart } from "@/components/cart-provider";
import { CHECKOUT_ATTEMPT_KEY, getCartDetails, UUID_PATTERN, type CartProduct } from "@/lib/cart";
import { validateCheckout, type CheckoutErrors } from "@/lib/checkout";
import { formatNpr } from "@/lib/format";

const fieldClass = "mt-2 block min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/20";
type Attempt = { id: string; fingerprint: string };

export function CheckoutForm({ products }: { products: CartProduct[] }) {
  const { items, ready, clear, storageUnavailable } = useCart();
  const { lines, total, unavailable } = getCartDetails(items, products);
  const [pending, setPending] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const attempt = useRef<Attempt | null>(null);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready || unavailable) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const validation = validateCheckout({ requestId: crypto.randomUUID(), customer: { name: form.get("name"), phone: form.get("phone"), address: form.get("address"), district: form.get("district") }, items });
    setError("");
    if (!validation.ok) {
      setErrors(validation.errors);
      const firstField = ["name", "phone", "address", "district"].find((name) => validation.errors[name as keyof CheckoutErrors]);
      (formElement.elements.namedItem(firstField ?? "") as HTMLElement | null)?.focus();
      return;
    }
    setErrors({});
    submitting.current = true;
    setPending(true);
    try {
      const payload = validation.value;
      payload.items.sort((a, b) => a.productId.localeCompare(b.productId));
      const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify({ customer: payload.customer, items: payload.items })));
      const fingerprint = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
      // Persist a retry token, without storing the customer's contact details.
      if (!attempt.current) {
        try {
          const stored = JSON.parse(localStorage.getItem(CHECKOUT_ATTEMPT_KEY) ?? "null");
          if (stored && UUID_PATTERN.test(stored.id) && typeof stored.fingerprint === "string") attempt.current = stored;
        } catch { /* In-memory retries still work if storage is unavailable. */ }
      }
      if (attempt.current?.fingerprint !== fingerprint) attempt.current = { id: crypto.randomUUID(), fingerprint };
      payload.requestId = attempt.current.id;
      try { localStorage.setItem(CHECKOUT_ATTEMPT_KEY, JSON.stringify(attempt.current)); } catch { /* Optional persistence. */ }
      const response = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.errors ?? {});
        setError(result.message ?? "We could not place your order. Please try again.");
        if (response.status === 409) router.refresh();
        return;
      }
      if (typeof result.orderId !== "string" || !UUID_PATTERN.test(result.orderId)) throw new Error("Invalid checkout response");
      setOrderPlaced(true);
      clear();
      try { localStorage.removeItem(CHECKOUT_ATTEMPT_KEY); } catch { /* The order is already saved. */ }
      router.replace(`/order-success/${result.orderId}`);
      router.refresh();
    } catch {
      setError("We could not confirm your order. Please retry here; the same attempt will not create a second order.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12">
      <Link href="/cart" className="text-sm text-emerald-900 underline underline-offset-4">Back to cart</Link>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl">Checkout</h1>
      {orderPlaced ? <p role="status" className="mt-6">Your order is confirmed. Opening your receipt…</p> : !ready ? <p role="status" className="mt-6">Loading your cart…</p> : !items.length ? <div className="mt-8 rounded-2xl border border-stone-200 bg-white p-7"><p className="text-stone-600">Your cart is empty. Add a product before checking out.</p><Link href="/" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-900 px-5 py-3 font-medium text-white">Browse products</Link></div> : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_22rem]">
          <form onSubmit={submit} noValidate aria-busy={pending} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
            <h2 className="mb-6 text-xl font-semibold">Delivery details</h2>
            <fieldset disabled={pending} className="space-y-5 disabled:opacity-70">
              <legend className="sr-only">Your name and delivery address</legend>
              <div><label htmlFor="customer-name" className="font-medium">Full name</label><input id="customer-name" name="name" autoComplete="name" required maxLength={100} className={fieldClass} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} />{errors.name ? <p id="name-error" className="mt-2 text-sm text-red-700">{errors.name}</p> : null}</div>
              <div><label htmlFor="customer-phone" className="font-medium">Phone number</label><input id="customer-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={20} placeholder="98XXXXXXXX" className={fieldClass} aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-hint phone-error" : "phone-hint"} /><p id="phone-hint" className="mt-2 text-sm text-stone-600">10-digit Nepal mobile number; +977 is also accepted.</p>{errors.phone ? <p id="phone-error" className="mt-2 text-sm text-red-700">{errors.phone}</p> : null}</div>
              <div><label htmlFor="customer-address" className="font-medium">Delivery address</label><textarea id="customer-address" name="address" autoComplete="street-address" required rows={3} maxLength={500} placeholder="Street, ward, municipality and a nearby landmark" className={fieldClass} aria-invalid={!!errors.address} aria-describedby={errors.address ? "address-error" : undefined} />{errors.address ? <p id="address-error" className="mt-2 text-sm text-red-700">{errors.address}</p> : null}</div>
              <div><label htmlFor="customer-district" className="font-medium">District</label><input id="customer-district" name="district" autoComplete="address-level2" required maxLength={80} placeholder="e.g. Kathmandu" className={fieldClass} aria-invalid={!!errors.district} aria-describedby={errors.district ? "district-error" : undefined} />{errors.district ? <p id="district-error" className="mt-2 text-sm text-red-700">{errors.district}</p> : null}</div>
            </fieldset>
            <div className="my-6 rounded-xl bg-emerald-50 p-4"><h2 className="font-semibold text-emerald-950">Cash on Delivery</h2><p className="mt-1 text-sm text-emerald-900">Pay in cash when your order arrives.</p></div>
            {storageUnavailable ? <p className="mb-4 text-sm text-amber-800">Keep this tab open until your order is confirmed; browser storage is unavailable.</p> : null}
            {unavailable ? <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">Some items are unavailable in the requested quantity. <Link href="/cart" className="font-semibold underline">Update your cart</Link> before ordering.</p> : null}
            {error || errors.cart || Object.keys(errors).length ? <div role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error || errors.cart || "Please correct the highlighted delivery details."}</div> : null}
            <button type="submit" disabled={pending || unavailable} className="min-h-12 w-full rounded-xl bg-emerald-900 px-6 py-3 font-semibold text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{pending ? "Placing your order…" : "Place order — Cash on Delivery"}</button>
          </form>
          <aside className="h-fit rounded-2xl border border-stone-200 bg-[#f5f2e9] p-6">
            <h2 className="text-lg font-semibold">Your order</h2>
            <ul className="my-5 space-y-4">{lines.map((line) => <li key={line.productId} className="flex justify-between gap-4 text-sm"><span className="min-w-0">{line.product?.name ?? "Unavailable product"}<span className="mt-1 block text-stone-600">Quantity: {line.quantity}</span></span><span className="shrink-0 font-medium">{line.product ? formatNpr(line.product.price_npr * line.quantity) : "—"}</span></li>)}</ul>
            <div className="flex flex-wrap justify-between gap-3 border-t border-stone-300 pt-5 text-lg font-semibold"><span>Total</span><span>{formatNpr(total)}</span></div>
            <p className="mt-4 text-sm leading-6 text-stone-600">Current prices and stock are confirmed when your order is placed.</p>
          </aside>
        </div>
      )}
    </section>
  );
}
