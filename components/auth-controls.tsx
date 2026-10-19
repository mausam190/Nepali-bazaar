"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AuthControls() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const supabase = createClient();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(!!session?.user);
    });
    // Session state here controls navigation only; protected APIs verify users.
    void supabase.auth.getUser().then(({ data }) => { if (active) setSignedIn(!!data.user); }).catch(() => { if (active) setSignedIn(false); });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  async function logout() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      // Notify other browser clients after the server has cleared its cookies.
      await createClient().auth.signOut({ scope: "local" });
      window.location.assign("/login");
    } catch { setError("Could not log out. Please try again."); setPending(false); }
  }

  return (
    <nav aria-label="Account" className="col-span-2 flex min-h-11 flex-wrap items-center justify-end gap-x-5 gap-y-2 text-sm md:col-span-3">
      {signedIn === null ? <span className="text-stone-500">Account…</span> : signedIn ? <><Link href="/account/orders" className="inline-flex min-h-11 items-center rounded font-medium text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-800">My orders</Link><button type="button" onClick={logout} disabled={pending} className="min-h-11 rounded font-medium text-stone-600 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-800 disabled:opacity-50">{pending ? "Logging out…" : "Log out"}</button></> : <><Link href="/login" className="inline-flex min-h-11 items-center rounded font-medium text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-800">Log in</Link><Link href="/signup" className="inline-flex min-h-11 items-center rounded font-medium text-emerald-900 hover:underline focus-visible:outline-2 focus-visible:outline-emerald-800">Sign up</Link></>}
      {error ? <p role="alert" className="w-full text-right text-red-700">{error}</p> : null}
    </nav>
  );
}
