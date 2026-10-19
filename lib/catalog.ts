import "server-only";
import { cache } from "react";
import { createCatalogClient } from "@/lib/supabase/server";

export type Category = { id: string; name: string; slug: string };
export type Product = {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  price_npr: number;
  stock: number;
  image_url: string | null;
};
const productFields = "id, category_id, name, slug, description, price_npr, stock, image_url";

function checkError(error: { code?: string } | null) {
  if (error) {
    console.error("Catalog query failed", { code: error.code });
    throw new Error("The catalog could not be loaded. Please try again.");
  }
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const { data, error } = await createCatalogClient().from("categories")
    .select("id, name, slug").order("name").returns<Category[]>();
  checkError(error);
  return data ?? [];
});

export const getCategory = cache(async (slug: string): Promise<Category | null> => {
  const { data, error } = await createCatalogClient().from("categories")
    .select("id, name, slug").eq("slug", slug).maybeSingle<Category>();
  checkError(error);
  return data;
});

export async function getProducts(options: { categoryId?: string; search?: string } = {}): Promise<Product[]> {
  let query = createCatalogClient().from("products").select(productFields)
    .eq("is_active", true).order("name");
  if (options.categoryId) query = query.eq("category_id", options.categoryId);
  if (options.search) {
    // Escape LIKE wildcards so customer input is a literal name substring.
    const literalSearch = options.search.replace(/[\\%_]/g, "\\$&");
    query = query.ilike("name", `%${literalSearch}%`);
  }
  const { data, error } = await query.returns<Product[]>();
  checkError(error);
  return data ?? [];
}

export const getProduct = cache(async (slug: string): Promise<Product | null> => {
  const { data, error } = await createCatalogClient().from("products")
    .select(productFields).eq("is_active", true).eq("slug", slug).maybeSingle<Product>();
  checkError(error);
  return data;
});
