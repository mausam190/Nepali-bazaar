"use client";

import Link from "next/link";
import { useState } from "react";

export default function PageError() {
  const [retrying, setRetrying] = useState(false);
  return (
    <section className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">This page couldn&apos;t be loaded.</h1>
      <p role="alert" className="mt-4 leading-7 text-stone-600">Please check your connection and try again in a moment. Your saved cart will still be here.</p>
      {/* Reload to retry the server query, not just the failed React render. */}
      <button type="button" disabled={retrying} onClick={() => { setRetrying(true); window.location.reload(); }} className="mt-7 min-h-12 rounded-xl bg-emerald-900 px-6 py-3 font-medium text-white hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800 disabled:opacity-60">{retrying ? "Trying again…" : "Try again"}</button>
      <Link href="/" className="mx-auto mt-4 flex min-h-11 w-fit items-center text-emerald-900 underline underline-offset-4">Back to the shop</Link>
    </section>
  );
}
