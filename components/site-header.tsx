import Link from "next/link";
import { siteName } from "@/lib/site";
import { CartLink } from "@/components/cart-link";
import { AuthControls } from "@/components/auth-controls";

export function Header() {
  return (
    <header className="border-b border-stone-200 bg-[#fffdf9]">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto] items-center gap-4 px-4 py-5 sm:px-6 md:grid-cols-[auto_1fr_auto] md:gap-8 lg:px-10">
        <Link href="/" aria-label={`${siteName} home`} className="flex w-fit items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">
          <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-900 text-lg font-bold text-white">N</span>
          <span className="text-lg font-bold tracking-tight text-stone-900">{siteName}</span>
        </Link>
        <form action="/search" method="get" role="search" className="col-span-2 row-start-2 flex min-w-0 rounded-xl border border-stone-300 bg-white focus-within:border-emerald-800 focus-within:ring-2 focus-within:ring-emerald-800/20 md:col-span-1 md:col-start-2 md:row-start-1">
          <label htmlFor="catalog-search" className="sr-only">Search products by name</label>
          <input id="catalog-search" name="q" type="search" placeholder="Search everyday essentials..." maxLength={100} className="min-w-0 flex-1 rounded-l-xl bg-transparent px-4 py-3 text-base text-stone-900 outline-none placeholder:text-stone-500" />
          <button type="submit" aria-label="Search" className="flex min-h-11 min-w-12 items-center justify-center rounded-r-xl text-emerald-900 transition hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-800">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></svg>
          </button>
        </form>
        <CartLink />
        <AuthControls />
      </div>
    </header>
  );
}
