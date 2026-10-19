import Link from "next/link";
import { CategoryStrip } from "@/components/category-strip";
import { Suspense } from "react";
import { PageLoading, ProductGrid } from "@/components/product-grid";
import { getCategories, getProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site";

type Props = { searchParams: Promise<{ q?: string | string[] }> };

async function searchQuery(searchParams: Props["searchParams"]) {
  const { q } = await searchParams;
  return (Array.isArray(q) ? q[0] : q)?.trim() ?? "";
}

export async function generateMetadata({ searchParams }: Props) {
  const query = await searchQuery(searchParams);
  return pageMetadata(query && query.length <= 100 ? `Search: ${query}` : "Search the shop", "Search Nepal Bazaar products by name. Find everyday essentials, view prices in NPR and pay cash on delivery.", false);
}

export default async function SearchPage({ searchParams }: Props) {
  const query = await searchQuery(searchParams);
  return <Suspense key={query} fallback={<PageLoading label="Searching products…" />}><SearchContent query={query} /></Suspense>;
}

async function SearchContent({ query }: { query: string }) {
  const tooLong = query.length > 100;
  const [categories, products] = await Promise.all([
    getCategories(),
    query && !tooLong ? getProducts({ search: query }) : Promise.resolve([]),
  ]);
  return (
    <>
      <CategoryStrip categories={categories} />
      <section aria-labelledby="search-title" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-10">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800">Find your everyday essentials</p>
        <h1 id="search-title" className="break-words text-3xl font-semibold tracking-tight sm:text-4xl">{tooLong || !query ? "Search the shop" : <>Results for &ldquo;{query}&rdquo;</>}</h1>
        <p className="mb-8 mt-3 text-stone-600">
          {tooLong ? "Please use 100 characters or fewer in your search." : query ? `${products.length} ${products.length === 1 ? "product" : "products"} found` : "Enter a product name in the search bar above to get started."}
        </p>
        {query && !tooLong ? <ProductGrid products={products} emptyMessage="No products matched your search. Try a different name or a shorter search." /> : null}
        <Link href="/" className="mt-8 inline-flex min-h-11 items-center rounded text-sm font-medium text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">Browse all products</Link>
      </section>
    </>
  );
}
