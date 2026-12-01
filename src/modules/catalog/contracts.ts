import { z } from "zod";
export const catalogQuerySchema = z.object({
  ids: z
    .string()
    .max(2400)
    .transform((value) => value.split(","))
    .pipe(z.array(z.uuid()).min(1).max(24))
    .optional(),
  q: z.string().trim().max(100).default(""),
  category: z
    .string()
    .regex(/^[a-z0-9-]*$/)
    .max(80)
    .default(""),
  sort: z
    .enum(["curated", "newest", "price-asc", "price-desc"])
    .default("curated"),
  format: z.string().trim().max(20).default(""),
  maxPrice: z.coerce.number().int().min(0).max(100000000).optional(),
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(12),
});
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
export type CategoryDto = {
  slug: string;
  name: string;
  description: string;
  icon: string;
  count: number;
};
export type ProductDto = {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: { slug: string; name: string };
  store: { slug: string; name: string };
  priceMinor: string;
  currency: string;
  previewPath: string;
  formats: string[];
  compatibility: string[];
  license: string;
  includedFiles: number;
  featured: boolean;
  isPreview: boolean;
};
export type CatalogResult = {
  products: ProductDto[];
  total: number;
  page: number;
  pages: number;
  preview: boolean;
};
export function isPreviewCatalog(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return (
    env.CATALOG_MODE === "preview" &&
    env.APP_ENV !== "production" &&
    env.VERCEL_ENV !== "production"
  );
}
