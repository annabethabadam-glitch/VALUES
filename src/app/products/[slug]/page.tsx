import {
  pageMetadata,
  breadcrumbSchema,
  canonicalUrl,
} from "@/modules/seo/config";
import { JsonLd } from "@/components/seo/json-ld";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowUpRight, Download } from "lucide-react";
import { getProduct, searchCatalog } from "@/modules/catalog/service";
import { formatPrice } from "@/modules/catalog/money";
import { SaveButton } from "@/components/saved";
import { ProductCard } from "@/components/product-card";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await getProduct(slug);
  return pageMetadata(
    p?.title ?? "Resource not found",
    p?.description ?? "Find digital creative resources on VALUES.",
    `/products/${encodeURIComponent(slug)}`,
    { private: !p || p.isPreview },
  );
}
export default async function ProductDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const related = await searchCatalog({
    category: product.category.slug,
    limit: 5,
  });
  return (
    <div className="container marketplace-content">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Marketplace", path: "/marketplace" },
          { name: product.title, path: `/products/${product.slug}` },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": product.isPreview ? "CreativeWork" : "Product",
          name: product.title,
          description: product.description,
          url: canonicalUrl(`/products/${product.slug}`),
          image: canonicalUrl(product.previewPath),
          ...(product.isPreview
            ? { creativeWorkStatus: "Development concept" }
            : { category: product.category.name }),
        }}
      />

      <div className="breadcrumbs" style={{ marginTop: 29 }}>
        <Link href="/">Home</Link>
        <span>/</span>
        <Link href="/marketplace">Marketplace</Link>
        <span>/</span>
        <Link href={`/marketplace?category=${product.category.slug}`}>
          {product.category.name}
        </Link>
      </div>
      <div className="detail-grid">
        <div className="detail-art">
          <Image
            src={product.previewPath}
            width={800}
            height={600}
            alt={`${product.title} original concept preview`}
            priority
          />
          {product.isPreview && (
            <div className="catalog-status" style={{ marginTop: 14 }}>
              Original concept artwork. This listing is for development review,
              not a downloadable product.
            </div>
          )}
        </div>
        <div className="detail-copy">
          <div className="eyebrow">{product.category.name.toUpperCase()}</div>
          <h1>{product.title}</h1>
          <Link href={`/stores/${product.store.slug}`} className="detail-store">
            By {product.store.name} <ArrowUpRight size={13} />
          </Link>
          <p className="detail-description">{product.description}</p>
          <div className="detail-price">
            {formatPrice(product.priceMinor, product.currency)}
          </div>
          <p className="detail-price-note">
            {product.isPreview
              ? "Illustrative preview price. Launch currency is not selected."
              : "Displayed listing price. Checkout is not open yet."}
          </p>
          <SaveButton id={product.id} label />
          <div className="detail-notice">
            <Download
              size={15}
              style={{
                display: "inline",
                verticalAlign: "middle",
                marginRight: 6,
              }}
            />
            Purchases and downloads are not open yet. This development phase
            lets you explore the catalog and save ideas; no payment will be
            taken.
          </div>
          <dl className="detail-facts">
            <div>
              <dt>FILE FORMATS</dt>
              <dd>{product.formats.join(", ")}</dd>
            </div>
            <div>
              <dt>DESIGNED FOR</dt>
              <dd>{product.compatibility.join(", ")}</dd>
            </div>
            <div>
              <dt>CONCEPT FILE COUNT</dt>
              <dd>{product.includedFiles} planned files</dd>
            </div>
            <div>
              <dt>DELIVERY</dt>
              <dd>Digital product · no physical shipping</dd>
            </div>
            <div style={{ gridColumn: "1/-1" }}>
              <dt>LICENSE</dt>
              <dd>{product.license}</dd>
            </div>
          </dl>
        </div>
      </div>
      {related.products.filter((p) => p.id !== product.id).length > 0 && (
        <section>
          <div className="section-heading related-heading">
            <h2>A few more good finds.</h2>
            <Link
              href={`/marketplace?category=${product.category.slug}`}
              className="text-link"
            >
              Explore the category <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="product-grid">
            {related.products
              .filter((p) => p.id !== product.id)
              .slice(0, 4)
              .map((p) => (
                <ProductCard product={p} key={p.id} />
              ))}
          </div>
        </section>
      )}
    </div>
  );
}
