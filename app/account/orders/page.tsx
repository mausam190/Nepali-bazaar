import { redirect } from "next/navigation";
import { OrdersView } from "@/components/orders-view";
import { hasSessionCookie } from "@/lib/auth-session";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("My orders", "View the items, totals and current status of your Nepal Bazaar orders.", false);

export default async function OrdersPage() {
  if (!await hasSessionCookie()) redirect("/login?next=%2Faccount%2Forders");
  // Cookie presence only avoids an unnecessary loading screen for guests.
  // The API checks the actual identity before returning any order information.
  return <OrdersView />;
}
