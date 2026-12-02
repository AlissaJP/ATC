// Audit A-34 — sitemap.xml : pages publiques, catégories, produits publiés et packages.
import type { MetadataRoute } from "next";
import { URL_SITE } from "@/lib/constants/site";
import { categories } from "@/lib/mock-data/categories";
import { listerProduits } from "@/lib/services/produits";
import { listerPackages } from "@/lib/services/packages";

const PAGES_FIXES = ["/", "/packages", "/packages/configurateur", "/faq", "/contact", "/a-propos", "/cgv", "/confidentialite", "/mentions-legales"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [produits, packages] = await Promise.all([listerProduits(), listerPackages()]);
  const chemins = [
    ...PAGES_FIXES,
    ...categories.map((c) => `/categorie/${c.slug}`),
    ...produits.map((p) => `/produit/${p.slug}`),
    ...packages.map((p) => `/packages/${p.slug}`),
  ];
  return chemins.map((chemin) => ({ url: `${URL_SITE}${chemin === "/" ? "" : chemin}` }));
}
