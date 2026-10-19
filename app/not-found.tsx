import Link from "next/link";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Page not found", "This page could not be found. Return to Nepal Bazaar to browse products and everyday essentials.", false);

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold tracking-widest text-emerald-800">404</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">We couldn&apos;t find that page.</h1>
      <p className="mt-4 leading-7 text-stone-600">The product or category may no longer be available. There&apos;s more to explore in the shop.</p>
      <Link href="/" className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-emerald-900 px-6 py-3 font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">Back to the shop</Link>
    </section>
  );
}
