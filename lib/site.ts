import type { Metadata } from "next";

export const siteName = "Nepal Bazaar";

export function pageMetadata(title: string, description: string, index = true): Metadata {
  return {
    title: `${title} | ${siteName}`,
    description,
    ...(!index ? { robots: { index: false, follow: false } } : {}),
  };
}
