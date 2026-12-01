import { pageMetadata } from "@/modules/seo/config";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/modules/catalog/service";
import { ProductCard } from "@/components/product-card";
import { CatalogStatus } from "@/components/catalog-status";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const store = await getStore((await params).slug);
  return pageMetadata(
    store?.name ?? "Store not found",
    store?.description ?? "Independent creators on VALUES.",
    `/stores/${encodeURIComponent((await params).slug)}`,
    { private: !store || store.products.some((p) => p.isPreview) },
  );
}
export default async function Storefront({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const store = await getStore((await params).slug);
  if (!store) notFound();
  return (
    <div className="container marketplace-content">
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/marketplace">Marketplace</Link>
          <span>/</span>
          {store.name}
        </div>
        <div className="eyebrow">AN INDEPENDENT PERSPECTIVE</div>
        <h1>{store.name}</h1>
        <p>{store.description}</p>
      </div>
      {store.products.some((p) => p.isPreview) && <CatalogStatus />}
      <div className="section-heading">
        <h2>From this creative corner.</h2>
        <span className="result-count">
          {store.products.length} visible resources
        </span>
      </div>
      <div className="product-grid">
        {store.products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
