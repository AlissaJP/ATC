// Audit A-34 — robots.txt : pages privées exclues, sitemap déclaré.
import type { MetadataRoute } from "next";
import { CHEMINS_PRIVES, URL_SITE } from "@/lib/constants/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: CHEMINS_PRIVES },
    sitemap: `${URL_SITE}/sitemap.xml`,
  };
}
