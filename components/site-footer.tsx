import Link from "next/link";
import { siteName } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-stone-200 bg-[#f5f2e9]">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10">
        <div>
          <Link href="/" className="rounded font-bold text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">{siteName}</Link>
          <p className="mt-1 text-stone-600">Everyday shopping, a little closer.</p>
        </div>
        <p className="text-stone-600">Prices in NPR <span aria-hidden="true" className="px-2">&middot;</span> Cash on delivery</p>
      </div>
    </footer>
  );
}