"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setProductActive } from "@/app/admin/products/actions";

export function ProductVisibility({ id, active }: { id: string; active: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  async function toggle() {
    if (pending) return;
    setPending(true); setError("");
    try {
      const result = await setProductActive(id, !active);
      if (!result.ok) setError(result.message ?? "Could not update this product.");
      else router.refresh();
    } catch { setError("Could not update this product. Please try again."); }
    finally { setPending(false); }
  }
  return <div><button type="button" onClick={toggle} disabled={pending} className="min-h-11 rounded-xl border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50">{pending ? "Saving…" : active ? "Deactivate" : "Activate"}</button>{error ? <p role="alert" className="mt-2 max-w-xs text-sm text-red-700">{error}</p> : null}</div>;
}
