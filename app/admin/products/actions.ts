"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-server";
import { ID_PATTERN, validateProduct, type AdminResult } from "@/lib/admin";

export async function saveProduct(id: string | null, input: unknown, expectedStock?: number): Promise<AdminResult> {
  const client = await requireAdmin();
  if (id !== null && !ID_PATTERN.test(id)) return { ok: false, message: "Invalid product." };
  const { value, errors } = validateProduct(input);
  if (!value) return { ok: false, errors, message: "Check the highlighted fields." };
  if (id && (!Number.isInteger(expectedStock) || expectedStock! < 0)) return { ok: false, message: "Reload this product before saving." };
  const result = id
    ? await client.from("products").update(value).eq("id", id).eq("stock", expectedStock!).select("id").maybeSingle()
    : await client.from("products").insert(value).select("id").single();
  if (result.error) return { ok: false, message: result.error.code === "23505" ? "That slug is already used. Choose a unique slug." : result.error.code === "23503" ? "That category is unavailable. Reload and choose another." : "Could not save the product. Please try again." };
  if (!result.data) return { ok: false, message: "The stock changed or this product is unavailable. Reload the page before saving." };
  revalidatePath("/", "layout");
  return { ok: true, id: result.data.id };
}

export async function setProductActive(id: string, active: boolean): Promise<AdminResult> {
  const client = await requireAdmin();
  if (!ID_PATTERN.test(id) || typeof active !== "boolean") return { ok: false, message: "Invalid product update." };
  const { data, error } = await client.from("products").update({ is_active: active }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Could not update the product. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true };
}
