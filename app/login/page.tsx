import { AuthForm } from "@/components/auth-form";
import { safeAuthDestination } from "@/lib/auth";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Log in", "Log in to your Nepal Bazaar account to view your orders and continue shopping.", false);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return <AuthForm mode="login" nextPath={safeAuthDestination(next)} confirmationError={error === "confirmation"} />;
}
