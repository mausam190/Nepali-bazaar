import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-server";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";
import { ID_PATTERN, type AdminProduct } from "@/lib/admin";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = pageMetadata("Edit product", "Update a Nepal Bazaar product’s details, image, price and stock.", false);

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense key={(await params).id} fallback={<PageLoading label="Loading product details…" />}><EditProductContent params={params} /></Suspense>;
}

async function EditProductContent({ params }: { params: Promise<{ id: string }> }) {
  const client = await requireAdmin();
  const { id } = await params;
  if (!ID_PATTERN.test(id)) notFound();
  const [product, categories] = await Promise.all([
    client.from("products").select("id, category_id, name, slug, description, price_npr, stock, image_url, is_active").eq("id", id).maybeSingle<AdminProduct>(),
    client.from("categories").select("id, name").order("name"),
  ]);
  if (product.error || categories.error) throw new Error("Could not load product.");
  if (!product.data) notFound();
  return <section><h1 className="text-3xl font-semibold tracking-tight">Edit product</h1><ProductForm key={`${id}-${product.data.stock}`} product={product.data} categories={categories.data} /></section>;
}
