import type { Metadata } from "next";
export type SiteEnvironment = Record<string, string | undefined>;
export function siteOrigin(env: SiteEnvironment = process.env): string {
  try {
    const url = new URL(env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000");
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      throw new Error("Invalid origin");
    return url.origin;
  } catch {
    return "http://localhost:3000";
  }
}
export function canIndex(env: SiteEnvironment = process.env): boolean {
  const url = new URL(siteOrigin(env));
  const host = url.hostname;
  return (
    env.SEO_INDEXING_ENABLED === "true" &&
    env.APP_ENV === "production" &&
    env.CATALOG_MODE === "live" &&
    !["preview", "development"].includes(env.VERCEL_ENV ?? "") &&
    url.protocol === "https:" &&
    !host.includes(":") &&
    !/^\d+\.\d+\.\d+\.\d+$/.test(host) &&
    host.includes(".") &&
    !["localhost", "127.0.0.1", "0.0.0.0"].includes(host) &&
    ![
      ".e2b.app",
      ".vercel.app",
      ".localhost",
      ".local",
      ".test",
      ".invalid",
      ".example",
    ].some((suffix) => host.endsWith(suffix))
  );
}
export function canonicalUrl(
  path: string,
  env: SiteEnvironment = process.env,
): string {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\"))
    throw new Error("Expected a local canonical path");
  const url = new URL(path, siteOrigin(env));
  url.search = "";
  url.hash = "";
  return url.toString();
}
export const noIndex: Metadata["robots"] = { index: false, follow: false };
export function pageMetadata(
  title: string,
  description: string,
  path: string,
  options: { private?: boolean } = {},
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: canonicalUrl(path) },
    robots:
      options.private || !canIndex()
        ? noIndex
        : {
            index: true,
            follow: true,
            googleBot: {
              index: true,
              follow: true,
              "max-image-preview": "large",
              "max-snippet": -1,
            },
          },
    openGraph: {
      type: "website",
      siteName: "VALUES",
      title,
      description,
      url: canonicalUrl(path),
      locale: "en_US",
      images: [
        {
          url: canonicalUrl("/opengraph-image"),
          width: 1200,
          height: 630,
          alt: "VALUES — Discover. Create. Exchange.",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [canonicalUrl("/opengraph-image")],
    },
  };
}
export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalUrl(item.path),
    })),
  };
}
