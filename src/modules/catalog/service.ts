import "server-only";
import type { Prisma } from "@prisma/client";
import { getDb } from "@/platform/db/client";
import {
  catalogQuerySchema,
  isPreviewCatalog,
  type ProductDto,
  type CategoryDto,
  type CatalogResult,
} from "./contracts";

const publicInclude = {
  category: true,
  store: true,
} satisfies Prisma.ProductInclude;
type PublicRow = Prisma.ProductGetPayload<{ include: typeof publicInclude }>;
function visible(): Prisma.ProductWhereInput {
  return {
    status: "PUBLISHED",
    approvedAt: { not: null },
    publishedAt: { lte: new Date() },
    category: { active: true },
    store: { active: true, seller: { status: "ACTIVE" } },
    isPreview: isPreviewCatalog(),
  };
}
function dto(row: PublicRow): ProductDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    category: { slug: row.category.slug, name: row.category.name },
    store: { slug: row.store.slug, name: row.store.name },
    priceMinor: row.priceMinor.toString(),
    currency: row.currency,
    previewPath: row.previewPath.startsWith("/art/")
      ? row.previewPath
      : "/art/template.svg",
    formats: row.formats,
    compatibility: row.compatibility,
    license: row.license,
    includedFiles: row.includedFiles,
    featured: row.featured,
    isPreview: row.isPreview,
  };
}
export async function searchCatalog(input: unknown): Promise<CatalogResult> {
  const query = catalogQuerySchema.parse(input);
  const where: Prisma.ProductWhereInput = {
    ...visible(),
    ...(query.ids ? { id: { in: query.ids } } : {}),
    ...(query.category
      ? { category: { active: true, slug: query.category } }
      : {}),
    ...(query.q
      ? {
          OR: [
            { title: { contains: query.q, mode: "insensitive" } },
            { description: { contains: query.q, mode: "insensitive" } },
            { store: { name: { contains: query.q, mode: "insensitive" } } },
          ],
        }
      : {}),
    ...(query.format ? { formats: { has: query.format.toUpperCase() } } : {}),
    ...(query.maxPrice !== undefined
      ? { priceMinor: { lte: BigInt(query.maxPrice) } }
      : {}),
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "price-asc"
      ? [{ priceMinor: "asc" }, { id: "asc" }]
      : query.sort === "price-desc"
        ? [{ priceMinor: "desc" }, { id: "asc" }]
        : query.sort === "newest"
          ? [{ createdAt: "desc" }, { id: "asc" }]
          : [{ featured: "desc" }, { createdAt: "desc" }, { id: "asc" }];
  const [total, products] = await getDb().$transaction(
    [
      getDb().product.count({ where }),
      getDb().product.findMany({
        where,
        include: publicInclude,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  return {
    products: products.map(dto),
    total,
    page: query.page,
    pages: Math.ceil(total / query.limit),
    preview: isPreviewCatalog(),
  };
}
export async function getCategories(): Promise<CategoryDto[]> {
  const rows = await getDb().category.findMany({
    where: { active: true },
    orderBy: { position: "asc" },
    include: { _count: { select: { products: { where: visible() } } } },
  });
  return rows.map((row) => ({
    slug: row.slug,
    name: row.name,
    description: row.description,
    icon: row.icon,
    count: row._count.products,
  }));
}
export async function getProduct(slug: string): Promise<ProductDto | null> {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const row = await getDb().product.findFirst({
    where: { ...visible(), slug },
    include: publicInclude,
  });
  return row ? dto(row) : null;
}
export async function getStore(slug: string) {
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  const store = await getDb().store.findFirst({
    where: {
      slug,
      active: true,
      seller: { status: "ACTIVE" },
      products: { some: visible() },
    },
    select: {
      slug: true,
      name: true,
      description: true,
      products: {
        where: visible(),
        include: publicInclude,
        take: 24,
        orderBy: [{ featured: "desc" }, { id: "asc" }],
      },
    },
  });
  return store
    ? {
        slug: store.slug,
        name: store.name,
        description: store.description,
        products: store.products.map(dto),
      }
    : null;
}
// Always excludes development concepts, even if a preview flag is misconfigured.
export async function getIndexableCatalogPaths(): Promise<
  { path: string; updatedAt?: Date }[]
> {
  const rows = await getDb().product.findMany({
    where: { ...visible(), isPreview: false },
    take: 5000,
    orderBy: { id: "asc" },
    select: {
      slug: true,
      updatedAt: true,
      category: { select: { slug: true } },
      store: { select: { slug: true } },
    },
  });
  const paths = new Map<string, { path: string; updatedAt?: Date }>();
  for (const row of rows) {
    paths.set(`/products/${row.slug}`, {
      path: `/products/${row.slug}`,
      updatedAt: row.updatedAt,
    });
    paths.set(`/stores/${row.store.slug}`, {
      path: `/stores/${row.store.slug}`,
    });
    paths.set(`/categories/${row.category.slug}`, {
      path: `/categories/${row.category.slug}`,
    });
  }
  return [...paths.values()];
}
