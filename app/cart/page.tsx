import { CartView } from "@/components/cart-view";
import { getProducts } from "@/lib/catalog";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Your cart", "Review your products, quantities and total in NPR before checkout at Nepal Bazaar.", false);

export default function CartPage() {
  return <Suspense fallback={<PageLoading label="Loading your cart…" />}><CartContent /></Suspense>;
}

async function CartContent() {
  const products = await getProducts();
  return <CartView products={products} />;
}
