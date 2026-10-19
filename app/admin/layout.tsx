import Link from "next/link";
import { requireAdmin } from "@/lib/admin-server";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Admin", "Manage Nepal Bazaar products and customer orders.", false);

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <p className="text-xl font-semibold">Shop administration</p>
        <nav aria-label="Admin" className="flex flex-wrap gap-5 text-sm font-medium text-emerald-900">
          <Link href="/admin/products" className="inline-flex min-h-11 items-center underline underline-offset-4">Products</Link>
          <Link href="/admin/orders" className="inline-flex min-h-11 items-center underline underline-offset-4">Orders</Link>
          <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">View shop</Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
