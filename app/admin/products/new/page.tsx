import { requireAdmin } from "@/lib/admin-server";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";
import { ProductForm } from "@/components/admin/product-form";

export const metadata = pageMetadata("Add product", "Add a product and image to the Nepal Bazaar catalog.", false);

export default function NewProductPage() {
  return <Suspense fallback={<PageLoading label="Preparing the product form…" />}><NewProductContent /></Suspense>;
}

async function NewProductContent() {
  const client = await requireAdmin();
  const { data, error } = await client.from("categories").select("id, name").order("name");
  if (error) throw new Error("Could not load categories.");
  return <section><h1 className="text-3xl font-semibold tracking-tight">Add product</h1><ProductForm categories={data} /></section>;
}
