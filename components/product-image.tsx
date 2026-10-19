"use client";

import { useState } from "react";
import Image from "next/image";

export function ProductImage({ src, name, priority = false, sizes = "(max-width: 767px) 50vw, (max-width: 1023px) 33vw, (max-width: 1279px) 25vw, 280px" }: { src: string | null; name: string; priority?: boolean; sizes?: string }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);
  const validSource = src && (/^https?:\/\//i.test(src) || /^\/(?!\/)/.test(src) || src.startsWith("blob:"));
  // Existing external URLs and local upload previews still work without proxying
  // arbitrary hosts through the image optimizer. Storage images are optimized.
  const optimized = !!src?.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/product-images/`) && !src.includes("?");
  if (!validSource || failedSource === src) {
    return (
      <div className="flex aspect-square w-full flex-col items-center justify-center gap-3 bg-[#efeee7] px-3 text-stone-500" role="img" aria-label={`${name}: image unavailable`}>
        <svg aria-hidden="true" className="size-14 text-stone-400 sm:size-20" viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d="m40 12 26 14v29L40 70 14 55V26l26-14Z" /><path d="m14 26 26 15 26-15M40 41v29M27 19l26 15v12" />
        </svg>
        <span className="text-center text-xs">Image coming soon</span>
      </div>
    );
  }
  return (
    <div className="relative aspect-square w-full overflow-hidden bg-white">
      {loadedSource !== src ? <div aria-hidden="true" className="absolute inset-0 bg-stone-100 motion-safe:animate-pulse" /> : null}
      <Image
      key={src}
      src={src!}
      alt={name}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={!optimized}
      onLoad={() => setLoadedSource(src)}
      onError={() => setFailedSource(src)}
      className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none sm:p-5"
    />
    </div>
  );
}
