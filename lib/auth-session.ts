import "server-only";
import { cookies } from "next/headers";

// Presence is only a fast redirect for guests, never proof of identity.
// The orders API verifies the user with Supabase and queries through their RLS.
export async function hasSessionCookie() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return false;
  const prefix = `sb-${new URL(url).hostname.split(".")[0]}-auth-token`;
  const allCookies = (await cookies()).getAll();
  return allCookies.some(({ name, value }) => value && (name === prefix || (name.startsWith(`${prefix}.`) && /^\d+$/.test(name.slice(prefix.length + 1)))));
}
