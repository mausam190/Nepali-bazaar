import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryStrip } from "@/components/category-strip";
import { ProductImage } from "@/components/product-image";
import { getCategories, getProduct } from "@/lib/catalog";
import { formatNpr } from "@/lib/format";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const product = await getProduct((await params).slug);
  if (!product) return pageMetadata("Product not found", "This product is no longer available. Explore more products at Nepal Bazaar.", false);
  return pageMetadata(product.name, `${product.name} — ${formatNpr(product.price_npr)}. ${product.description?.trim() || "Shop at Nepal Bazaar with cash on delivery."}`.replace(/\s+/g, " ").slice(0, 160));
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  return <Suspense key={slug} fallback={<PageLoading label="Loading product details…" />}><ProductContent slug={slug} /></Suspense>;
}

async function ProductContent({ slug }: { slug: string }) {
  const [categories, product] = await Promise.all([getCategories(), getProduct(slug)]);
  if (!product) notFound();
  const category = categories.find((item) => item.id === product.category_id);
  const inStock = product.stock > 0;
  return (
    <>
      <CategoryStrip categories={categories} activeSlug={category?.slug} />
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
        <nav aria-label="Breadcrumb" className="mb-7 text-sm leading-6 text-stone-600">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <li><Link href="/" className="rounded underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-emerald-800">Shop</Link></li>
            {category ? <li><span aria-hidden="true" className="mr-2">/</span><Link href={`/category/${encodeURIComponent(category.slug)}`} className="rounded underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-emerald-800">{category.name}</Link></li> : null}
            <li aria-current="page"><span aria-hidden="true" className="mr-2">/</span>{product.name}</li>
          </ol>
        </nav>
        <article className="grid gap-8 md:grid-cols-2 md:gap-12 lg:gap-16">
          <div className="min-w-0 self-start overflow-hidden rounded-3xl border border-stone-200 bg-white"><ProductImage src={product.image_url} name={product.name} priority sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1279px) 50vw, 560px" /></div>
          <div className="min-w-0 py-1 md:py-5">
            {category ? <p className="mb-3 text-sm font-medium text-emerald-800">{category.name}</p> : null}
            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-stone-950 sm:text-4xl">{product.name}</h1>
            <p className="mt-5 text-3xl font-semibold text-emerald-950">{formatNpr(product.price_npr)}</p>
            <p className="mt-1 text-sm text-stone-500">Price in Nepalese rupees</p>
            <p className={`mt-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ${inStock ? "bg-emerald-50 text-emerald-900" : "bg-stone-100 text-stone-600"}`}><span aria-hidden="true" className={`size-2 rounded-full ${inStock ? "bg-emerald-600" : "bg-stone-400"}`} />{inStock ? "In stock" : "Out of stock"}</p>
            <div className="my-7 border-y border-stone-200 py-6">
              <h2 className="text-base font-semibold">About this product</h2>
              <p className="mt-3 whitespace-pre-line break-words text-base leading-7 text-stone-600">{product.description?.trim() || "More details about this product will be available soon."}</p>
            </div>
            <AddToCartButton productId={product.id} stock={product.stock} />
          </div>
        </article>
      </div>
    </>
  );
}
