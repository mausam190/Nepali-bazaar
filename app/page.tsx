import { CategoryStrip } from "@/components/category-strip";
import { Suspense } from "react";
import { PageLoading, ProductGrid } from "@/components/product-grid";
import { getCategories, getProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Everyday shopping, made simple", "Shop everyday essentials for life in Nepal. Browse products with clear prices in NPR and pay cash on delivery.");

export default function HomePage() {
  return <Suspense fallback={<PageLoading label="Loading the shop…" />}><HomeContent /></Suspense>;
}

async function HomeContent() {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);
  return (
    <>
      <CategoryStrip categories={categories} activeSlug="all" />
      <section className="border-b border-stone-200/70 bg-[#f5f2e9]" aria-labelledby="home-title">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-4 py-10 sm:px-6 sm:py-14 md:flex-row md:items-end lg:px-10">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Your everyday essentials</p>
            <h1 id="home-title" className="text-3xl font-semibold leading-tight tracking-tight text-stone-950 sm:text-5xl">Everyday shopping,<br /><span className="text-emerald-900">a little closer.</span></h1>
            <p className="mt-4 max-w-lg text-base leading-7 text-stone-600">From your morning chiya to the things that make a home. Discover everyday essentials for life in Nepal.</p>
          </div>
          <p className="w-fit rounded-full border border-emerald-900/15 bg-white/70 px-4 py-2 text-sm font-medium text-emerald-950">Clear prices. All in NPR.</p>
        </div>
      </section>
      <section aria-labelledby="products-title" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-10">
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h2 id="products-title" className="text-xl font-semibold tracking-tight sm:text-2xl">Explore the shop</h2>
          <p className="text-sm text-stone-500">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
