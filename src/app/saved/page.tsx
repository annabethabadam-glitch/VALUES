"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import { useSaved } from "@/components/saved";
import { ProductCard } from "@/components/product-card";
import type { ProductDto } from "@/modules/catalog/contracts";
export default function SavedPage() {
  const { ids } = useSaved();
  const key = ids.join(",");
  const [loaded, setLoaded] = useState<{
    key: string;
    products: ProductDto[];
    error: boolean;
  }>({ key: "", products: [], error: false });
  useEffect(() => {
    if (!key) return;
    const abort = new AbortController();
    const selected = key.split(",");
    const chunks: string[][] = [];
    for (let i = 0; i < selected.length; i += 24)
      chunks.push(selected.slice(i, i + 24));
    Promise.all(
      chunks.map(async (chunk) => {
        const response = await fetch(
          `/api/v1/products?limit=24&ids=${encodeURIComponent(chunk.join(","))}`,
          { signal: abort.signal },
        );
        if (!response.ok) throw new Error("Catalog unavailable");
        const json = await response.json();
        return json.data as ProductDto[];
      }),
    )
      .then((results) =>
        setLoaded({ key, products: results.flat(), error: false }),
      )
      .catch((error) => {
        if (error.name !== "AbortError")
          setLoaded({ key, products: [], error: true });
      });
    return () => abort.abort();
  }, [key]);
  const loading = Boolean(key) && loaded.key !== key;
  const saved = key ? loaded.products.filter((p) => ids.includes(p.id)) : [];
  return (
    <div className="container marketplace-content">
      <div className="page-heading">
        <div className="eyebrow">KEEP A LITTLE INSPIRATION</div>
        <h1>Your collection of good finds.</h1>
        <p>
          A browser-local inspiration board, not an account wishlist. Saved
          references stay on this device and may be removed by your browser. No
          private account information is stored.
        </p>
      </div>
      {loading ? (
        <div className="empty-state" role="status">
          Finding your saved ideas…
        </div>
      ) : key && loaded.error ? (
        <div className="empty-state" role="alert">
          <h2>We couldn’t load the catalog.</h2>
          <p>
            Your saved references haven’t been removed. Please refresh and try
            again.
          </p>
        </div>
      ) : saved.length ? (
        <>
          <p className="result-count" style={{ marginBottom: 24 }}>
            Your currently available saved resources. Unpublished resources are
            not shown.
          </p>
          <div className="product-grid">
            {saved.map((p) => (
              <ProductCard product={p} key={p.id} />
            ))}
          </div>
        </>
      ) : (
        <div className="empty-state">
          <Heart size={30} strokeWidth={1} />
          <h2>Make room for a few favourites.</h2>
          <p>Tap the heart on a resource to keep it here while you explore.</p>
          <Link className="button button-primary" href="/marketplace">
            Find something good <ArrowRight size={15} />
          </Link>
        </div>
      )}
    </div>
  );
}
