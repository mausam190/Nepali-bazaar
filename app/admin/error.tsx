"use client";

import { useState } from "react";

export default function AdminError() {
  const [retrying, setRetrying] = useState(false);
  return <div role="alert" className="rounded-2xl bg-red-50 p-6 text-red-800"><h1 className="text-xl font-semibold">This admin page could not be loaded.</h1><p className="mt-2">Please check your connection and try again. If you were saving changes, review the product or order before submitting again.</p><button disabled={retrying} onClick={() => { setRetrying(true); window.location.reload(); }} type="button" className="mt-4 min-h-11 rounded-lg border border-red-300 px-4 font-semibold disabled:opacity-60">{retrying ? "Trying again…" : "Try again"}</button></div>;
}
