import type { MetadataRoute } from "next";
import { SEO } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/og/"],
        disallow: [
          "/api/", "/admin", "/auth", "/login", "/signup", "/reset-password",
          "/onboarding", "/verify", "/appeal", "/dashboard", "/cart", "/orders",
          "/messages", "/notifications", "/points", "/pay/", "/settings",
          "/saved-searches", "/listings/new", "/coming-soon",
        ],
      },
    ],
    sitemap: `${SEO.url}/sitemap.xml`,
  };
}