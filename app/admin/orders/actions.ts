"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-server";
import { ID_PATTERN, isOrderStatus, type AdminResult } from "@/lib/admin";

export async function updateOrderStatus(id: string, status: unknown): Promise<AdminResult> {
  const client = await requireAdmin();
  if (!ID_PATTERN.test(id) || !isOrderStatus(status)) return { ok: false, message: "Choose a valid order status." };
  const { data, error } = await client.from("orders").update({ status }).eq("id", id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Could not change this order's status. Please try again." };
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/account/orders");
  return { ok: true };
}
