import { AuthForm } from "@/components/auth-form";
import { safeAuthDestination } from "@/lib/auth";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata("Create an account", "Create your Nepal Bazaar account to keep your orders together. Guest checkout is also available.", false);

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <AuthForm mode="signup" nextPath={safeAuthDestination(next)} />;
}
