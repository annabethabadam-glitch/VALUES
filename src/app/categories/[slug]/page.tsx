import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategories, searchCatalog } from "@/modules/catalog/service";
import { pageMetadata, breadcrumbSchema } from "@/modules/seo/config";
import { JsonLd } from "@/components/seo/json-ld";
import { ProductCard } from "@/components/product-card";
import { CatalogStatus } from "@/components/catalog-status";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => c.slug === slug);
  return pageMetadata(
    category
      ? `${category.name} — Digital creative resources`
      : "Category not found",
    category?.description ?? "Explore creative resources on VALUES.",
    `/categories/${encodeURIComponent(slug)}`,
    { private: !category },
  );
}
export default async function CategoryDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = (await getCategories()).find((c) => c.slug === slug);
  if (!category) notFound();
  const result = await searchCatalog({ category: slug });
  return (
    <div className="container marketplace-content">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          { name: category.name, path: `/categories/${slug}` },
        ])}
      />
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/categories">Categories</Link>
          <span>/</span>
          {category.name}
        </div>
        <div className="eyebrow">FIND YOUR CREATIVE STARTING POINT</div>
        <h1>{category.name}</h1>
        <p>{category.description}</p>
        <p>
          Review the file formats, compatible software and license details
          before choosing a resource. Preview listings are concepts, not
          purchasable products.
        </p>
      </div>
      {result.preview && <CatalogStatus />}
      <div className="product-grid">
        {result.products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      {!result.total && (
        <div className="empty-state">
          <h2>A new creative corner.</h2>
          <p>Published resources in this category will appear here.</p>
        </div>
      )}
      <Link
        href={`/marketplace?category=${slug}`}
        className="button button-outline"
        style={{ marginTop: 30 }}
      >
        Search and filter this category
      </Link>
    </div>
  );
}
