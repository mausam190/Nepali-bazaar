import type { Metadata } from "next";
import { Suspense } from "react";
import { Footer } from "@/components/site-footer";
import { Header } from "@/components/site-header";
import { CartProvider } from "@/components/cart-provider";
import "./globals.css";
import { Noto_Sans } from "next/font/google";
import { cn } from "@/lib/utils";
import { PageLoading } from "@/components/product-grid";

const notoSans = Noto_Sans({ subsets: ["latin"], variable: "--font-noto-sans", display: "swap" });


// Read current catalog availability and stock on each server request.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nepal Bazaar | Everyday shopping, made simple",
  description:
    "A simple online shopping experience for Nepal, with cash on delivery.",
  icons: {
    icon: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#064e3b"/><text x="32" y="44" text-anchor="middle" font-family="Arial,sans-serif" font-size="40" font-weight="700" fill="white">N</text></svg>')}`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", notoSans.variable)}>
      <body className="flex min-h-screen flex-col">
        <a href="#main-content" className="sr-only z-50 rounded-lg bg-emerald-950 px-5 py-3 text-white focus:not-sr-only focus:absolute focus:left-4 focus:top-4">Skip to content</a>
        <CartProvider>
          <Header />
          <main id="main-content" tabIndex={-1} className="min-w-0 flex-1">
            <Suspense fallback={<PageLoading />}>{children}</Suspense>
          </main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
