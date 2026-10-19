import type { Product } from "@/lib/catalog";
import { ProductCard } from "@/components/product-card";

export function PageLoading({ label = "Loading this page…" }: { label?: string }) {
  return (
    <div role="status" className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
      <p className="font-medium text-stone-600">{label}</p>
      <div aria-hidden="true" className="mt-6 space-y-4 motion-safe:animate-pulse">
        <div className="h-8 w-2/3 max-w-sm rounded-lg bg-stone-200" />
        <div className="h-4 w-full max-w-lg rounded bg-stone-100" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className="aspect-square rounded-2xl bg-stone-100" />)}
        </div>
      </div>
    </div>
  );
}

export function ProductGrid({ products, emptyMessage = "There are no products to browse just yet. Please check back soon." }: { products: Product[]; emptyMessage?: string }) {
  if (products.length === 0) {
    return <p role="status" className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center leading-7 text-stone-600">{emptyMessage}</p>;
  }
  return (
    <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => <li key={product.id} className="min-w-0"><ProductCard product={product} /></li>)}
    </ul>
  );
}
