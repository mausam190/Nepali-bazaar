import { CheckoutForm } from "@/components/checkout-form";
import { getProducts } from "@/lib/catalog";
import { Suspense } from "react";
import { PageLoading } from "@/components/product-grid";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Checkout", "Enter your delivery details and place your Nepal Bazaar order with cash on delivery.", false);

export default function CheckoutPage() {
  return <Suspense fallback={<PageLoading label="Preparing checkout…" />}><CheckoutContent /></Suspense>;
}

async function CheckoutContent() {
  const products = await getProducts();
  return <CheckoutForm products={products} />;
}
