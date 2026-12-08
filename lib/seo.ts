import type { Metadata, Viewport } from "next";

export const SEO = {
  name: "Despr8",
  url: "https://www.despr8.com.ng",
  description:
    "Despr8 is a student-to-student marketplace in Nigeria. Buy and sell bed frames, electronics, textbooks and graduation bundles safely on your campus, starting with AFIT Kaduna.",
};

export const rootMetadata: Metadata = {
  metadataBase: new URL(SEO.url),
  title: {
    default: "Despr8: Student Marketplace in Nigeria | Buy & Sell on Campus",
    template: "%s | Despr8",
  },
  description: SEO.description,
  applicationName: SEO.name,
  keywords: [
    "Despr8",
    "student marketplace Nigeria",
    "buy and sell on campus",
    "university marketplace Nigeria",
    "AFIT Kaduna marketplace",
    "sell used items students",
    "graduation bundles Nigeria",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SEO.name,
    url: SEO.url,
    title: "Despr8: Student Marketplace in Nigeria",
    description: SEO.description,
    locale: "en_NG",
    images: [{ url: "/og-default.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Despr8: Student Marketplace in Nigeria",
    description: SEO.description,
    images: ["/og-default.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_TOKEN,
    other: process.env.NEXT_PUBLIC_BING_TOKEN
      ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_TOKEN }
      : undefined,
  },
};

export const rootViewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};