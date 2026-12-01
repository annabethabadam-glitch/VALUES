import type { MetadataRoute } from "next";
import { canIndex, canonicalUrl } from "@/modules/seo/config";
import { guides } from "@/modules/content/guides";
import { getIndexableCatalogPaths } from "@/modules/catalog/service";
import { reportCatalogFailure } from "@/platform/monitoring/report";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!canIndex()) return [];
  const paths = [
    "/",
    "/marketplace",
    "/categories",
    "/about",
    "/sell",
    "/journal",
    ...guides.map((g) => `/journal/${g.slug}`),
  ];
  let catalog: { path: string; updatedAt?: Date }[] = [];
  try {
    catalog = await getIndexableCatalogPaths();
  } catch {
    reportCatalogFailure();
  }
  return [
    ...paths.map((path) => ({ url: canonicalUrl(path) })),
    ...catalog.map((item) => ({
      url: canonicalUrl(item.path),
      ...(item.updatedAt ? { lastModified: item.updatedAt } : {}),
    })),
  ];
}
