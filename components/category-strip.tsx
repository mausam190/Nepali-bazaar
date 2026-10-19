import Link from "next/link";
import type { Category } from "@/lib/catalog";

export function CategoryStrip({ categories, activeSlug }: { categories: Category[]; activeSlug?: string }) {
  const linkStyle = "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800";
  const activeStyle = "border-emerald-900 bg-emerald-900 text-white";
  const defaultStyle = "border-stone-200 bg-white text-stone-700 hover:border-emerald-800 hover:text-emerald-900";
  return (
    <nav aria-label="Product categories" className="border-b border-stone-200/80 bg-white/60">
      <div className="mx-auto flex max-w-7xl gap-2 overflow-x-auto px-4 py-4 sm:px-6 lg:px-10">
        <Link href="/" aria-current={activeSlug === "all" ? "page" : undefined} className={`${linkStyle} ${activeSlug === "all" ? activeStyle : defaultStyle}`}>All products</Link>
        {categories.map((category) => (
          <Link key={category.id} href={`/category/${encodeURIComponent(category.slug)}`} aria-current={activeSlug === category.slug ? "page" : undefined} className={`${linkStyle} ${activeSlug === category.slug ? activeStyle : defaultStyle}`}>
            {category.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}
