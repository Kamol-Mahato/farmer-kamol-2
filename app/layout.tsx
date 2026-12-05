import type { Metadata } from "next";
import { Suspense } from "react";
import { Hind_Siliguri } from "next/font/google";
import ConditionalLayout from "./components/ConditionalLayout";
import RootOrgSchema from "./components/RootOrgSchema";
import EnterKeyNav from "./components/EnterKeyNav";
import TopLoadingBar from "./components/TopLoadingBar";
import "./globals.css";
import { siteConfig } from "@/lib/siteConfig";
import DeferredAnalytics from "./components/DeferredAnalytics";

const hindSiliguri = Hind_Siliguri({
  weight: ["500", "600", "700"],
  subsets: ["bengali"],
  variable: "--font-hind-siliguri",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.domain.url),
  title: siteConfig.seo.defaultTitle,
  description: siteConfig.seo.description,
  manifest: "/manifest.webmanifest",
  keywords: [...siteConfig.seo.keywords],
  openGraph: {
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.seo.description,
    url: siteConfig.domain.url,
    siteName: siteConfig.brand.name,
    locale: "bn_BD",
    type: "website",
    images: [
      {
        url: siteConfig.domain.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.seo.defaultTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.seo.defaultTitle,
    description: siteConfig.seo.description,
    images: [siteConfig.domain.ogImage],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="bn" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://images.weserv.nl" />
        <link rel="dns-prefetch" href="https://images.weserv.nl" />
        <link
          rel="preconnect"
          href="https://pvixtqqcegfbxkhxogww.supabase.co"
          crossOrigin="anonymous"
        />
        <link
          rel="dns-prefetch"
          href="https://pvixtqqcegfbxkhxogww.supabase.co"
        />
      </head>
      <body
        className={`${hindSiliguri.variable} ${hindSiliguri.className} antialiased bg-gray-50 flex flex-col min-h-screen`}
      >
        <RootOrgSchema />
        <Suspense fallback={null}>
          <TopLoadingBar />
        </Suspense>
        <EnterKeyNav />
        <ConditionalLayout>{children}</ConditionalLayout>
        {/* GA + Clarity: প্রথম স্ক্রল/টাচ/ক্লিকের পর (বা ১০ সেকেন্ড পরে) লোড হয় */}
        <DeferredAnalytics gaId="G-8ZRHT134HL" />
      </body>
    </html>
  );
}