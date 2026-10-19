import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { formatNpr } from "@/lib/format";
import { ProductImage } from "@/components/product-image";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="h-full">
      <Link href={`/product/${encodeURIComponent(product.slug)}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition hover:border-emerald-800/50 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">
        <div className="overflow-hidden border-b border-stone-100"><ProductImage src={product.image_url} name={product.name} /></div>
        <div className="flex flex-1 flex-col p-3 sm:p-5">
          <h3 className="text-sm font-semibold leading-6 text-stone-900 group-hover:text-emerald-900 sm:text-base">{product.name}</h3>
          <p className="mb-3 mt-2 text-xs text-stone-600">{product.stock > 0 ? "In stock" : "Out of stock"}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
            <p className="text-base font-bold tracking-tight text-emerald-950 sm:text-lg">{formatNpr(product.price_npr)}</p>
            <span aria-hidden="true" className="text-lg text-emerald-800">&rarr;</span>
          </div>
        </div>
      </Link>
    </article>
  );
}
