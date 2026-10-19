import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Middleware refreshes cookies before rendering. Repeat authorization at the
// data boundary: layouts alone do not protect Server Actions or nested routes.
// React cache deduplicates only within a render/request, never across users.
export const requireAdmin = cache(async () => {
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) redirect("/login?next=%2Fadmin");
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("is_admin").eq("id", user.id).maybeSingle();
  if (profileError || profile?.is_admin !== true) redirect("/");
  // This is the user's client, not the service-role client; RLS still applies.
  return client;
});
