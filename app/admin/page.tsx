import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin-server";

export default async function AdminPage() {
  await requireAdmin();
  redirect("/admin/products");
}
