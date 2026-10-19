import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryStrip } from "@/components/category-strip";
import { Suspense } from "react";
import { PageLoading, ProductGrid } from "@/components/product-grid";
import { getCategories, getCategory, getProducts } from "@/lib/catalog";
import { pageMetadata } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const category = await getCategory((await params).slug);
  if (!category) return pageMetadata("Category not found", "This category is no longer available. Explore the shop for more everyday essentials.", false);
  return pageMetadata(category.name, `Browse ${category.name.toLowerCase()} at Nepal Bazaar. See prices in NPR and shop with cash on delivery.`);
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  return <Suspense key={slug} fallback={<PageLoading label="Loading this category…" />}><CategoryContent slug={slug} /></Suspense>;
}

async function CategoryContent({ slug }: { slug: string }) {
  const [categories, category] = await Promise.all([getCategories(), getCategory(slug)]);
  if (!category) notFound();
  const products = await getProducts({ categoryId: category.id });
  return (
    <>
      <CategoryStrip categories={categories} activeSlug={category.slug} />
      <section aria-labelledby="category-title" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-10">
        <Link href="/" className="rounded text-sm text-emerald-800 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800">All products</Link>
        <div className="mb-8 mt-5 flex flex-wrap items-baseline justify-between gap-3">
          <h1 id="category-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">{category.name}</h1>
          <p className="text-sm text-stone-500">{products.length} {products.length === 1 ? "product" : "products"}</p>
        </div>
        <ProductGrid products={products} emptyMessage="There are no products in this category yet. Explore another category or check back soon." />
      </section>
    </>
  );
}
