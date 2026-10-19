import Link from "next/link";
import { requireAdmin } from "@/lib/admin-server";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";
import { formatNpr } from "@/lib/format";
import { ProductVisibility } from "@/components/admin/product-visibility";

export const metadata = pageMetadata("Products", "Manage Nepal Bazaar product prices, stock, images and storefront availability.", false);

export default function ProductsPage() {
  return <Suspense fallback={<PageLoading label="Loading products…" />}><ProductsContent /></Suspense>;
}

async function ProductsContent() {
  const client = await requireAdmin();
  const [products, categories] = await Promise.all([
    client.from("products").select("id, name, slug, category_id, price_npr, stock, is_active").order("created_at", { ascending: false }).order("id"),
    client.from("categories").select("id, name"),
  ]);
  if (products.error || categories.error) throw new Error("Could not load products.");
  const names = new Map(categories.data.map((category) => [category.id, category.name]));
  return <section>
    <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-3xl font-semibold tracking-tight">Products</h1><Link href="/admin/products/new" className="inline-flex min-h-12 items-center rounded-xl bg-emerald-900 px-5 py-3 font-semibold text-white hover:bg-emerald-800">Add product</Link></div>
    <p className="mt-3 text-stone-600">Manage prices, stock and storefront availability.</p>
    {!products.data.length ? <p className="mt-8 rounded-xl border border-stone-200 p-6">No products yet. Add your first product.</p> : <div className="mt-7 space-y-4">{products.data.map((product) => <article key={product.id} className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-stone-200 bg-white p-5">
      <div className="min-w-0 flex-1 basis-56"><Link href={`/admin/products/${product.id}`} className="break-words text-lg font-semibold text-emerald-950 underline underline-offset-4">{product.name}</Link><p className="mt-2 text-sm text-stone-600">{names.get(product.category_id)} · Stock: {product.stock}</p><p className="mt-2 font-semibold">{formatNpr(product.price_npr)} <span className="ml-3 text-sm font-normal text-stone-600">{product.is_active ? "Active" : "Inactive"}</span></p></div>
      <div className="flex flex-wrap items-center gap-3"><Link href={`/admin/products/${product.id}`} className="inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 text-sm font-medium">Edit</Link>{product.is_active ? <Link href={`/product/${product.slug}`} className="inline-flex min-h-11 items-center px-2 text-sm text-emerald-900 underline">View in shop</Link> : null}<ProductVisibility id={product.id} active={product.is_active} /></div>
    </article>)}</div>}
  </section>;
}
