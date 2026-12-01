import { pageMetadata } from "@/modules/seo/config";
import { reportCatalogFailure } from "@/platform/monitoring/report";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import { searchCatalog, getCategories } from "@/modules/catalog/service";
import { catalogQuerySchema } from "@/modules/catalog/contracts";
import { ProductCard } from "@/components/product-card";
import { CatalogStatus } from "@/components/catalog-status";
import { Button } from "@/components/ui/button";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return pageMetadata(
    "Explore digital products & design resources",
    "Search templates, fonts, graphics, UI kits, planners and mockups. Filter creative resources by category, format and price.",
    "/marketplace",
    { private: Object.keys(query).length > 0 },
  );
}
export default async function Marketplace({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = catalogQuerySchema.safeParse(raw);
  if (!parsed.success)
    return (
      <div className="container empty-state">
        <h1>Let’s simplify that search.</h1>
        <p>
          One of the filters isn’t valid. Clear your filters and start again.
        </p>
        <Button asChild>
          <Link href="/marketplace">Reset filters</Link>
        </Button>
      </div>
    );
  const query = parsed.data;
  let result = null;
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  try {
    [result, categories] = await Promise.all([
      searchCatalog(query),
      getCategories(),
    ]);
  } catch {
    reportCatalogFailure();
  }
  const category = categories.find((c) => c.slug === query.category);
  const pageLink = (page: number) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(query))
      if (v !== "" && v !== undefined) p.set(k, String(v));
    p.set("page", String(page));
    return `/marketplace?${p}`;
  };
  return (
    <div className="container marketplace-content">
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          <span>Marketplace</span>
        </div>
        <div className="eyebrow">A WORLD OF CREATIVE POSSIBILITY</div>
        <h1>
          {query.q
            ? `Good finds for “${query.q}”`
            : (category?.name ?? "Find your next starting point.")}
        </h1>
        <p>
          {category?.description ??
            "Thoughtfully designed resources for whatever you’re making next. Explore, discover, and make something your own."}
        </p>
      </div>
      <form
        key={JSON.stringify(query)}
        action="/marketplace"
        className="catalog-tools"
      >
        <div className="filters">
          <label>
            Search
            <input
              name="q"
              defaultValue={query.q}
              placeholder="A resource, an idea…"
              maxLength={100}
            />
          </label>
          <label>
            Category
            <select
              aria-label="Category"
              name="category"
              defaultValue={query.category}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select aria-label="Sort by" name="sort" defaultValue={query.sort}>
              <option value="curated">Editor’s picks</option>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </label>
          <label>
            File format
            <select
              aria-label="File format"
              name="format"
              defaultValue={query.format}
            >
              <option value="">All formats</option>
              {[
                "FIG",
                "PDF",
                "CANVA",
                "OTF",
                "TTF",
                "PSD",
                "SVG",
                "PNG",
                "PPTX",
              ].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </label>
          {query.maxPrice !== undefined && (
            <input type="hidden" name="maxPrice" value={query.maxPrice} />
          )}
          <Button type="submit" size="small">
            <Search size={13} /> Find resources
          </Button>
        </div>
        <Link className="text-link" href="/marketplace">
          Clear filters
        </Link>
      </form>
      {result ? (
        <>
          <p className="result-count" style={{ marginBottom: 20 }}>
            {result.total} {result.total === 1 ? "resource" : "resources"}{" "}
            {query.maxPrice !== undefined
              ? "within your selected price limit"
              : "to explore"}
          </p>
          {result.preview && <CatalogStatus />}
          <div className="product-grid">
            {result.products.map((p, index) => (
              <ProductCard key={p.id} product={p} priority={index < 2} />
            ))}
          </div>
          {!result.products.length && (
            <div className="empty-state">
              <Search size={30} strokeWidth={1} />
              <h2>A fresh search might do it.</h2>
              <p>
                No resources match these filters. Try a different word, category
                or format.
              </p>
              <Button variant="outline" asChild>
                <Link href="/marketplace">Explore all resources</Link>
              </Button>
            </div>
          )}
          {result.pages > 1 && (
            <nav className="pagination" aria-label="Results pages">
              {result.page > 1 && (
                <Link
                  href={pageLink(result.page - 1)}
                  className="button button-outline"
                >
                  <ArrowLeft size={14} />
                  Previous
                </Link>
              )}
              <span>
                Page {result.page} of {result.pages}
              </span>
              {result.page < result.pages && (
                <Link
                  className="button button-outline"
                  href={pageLink(result.page + 1)}
                >
                  Next
                  <ArrowRight size={14} />
                </Link>
              )}
            </nav>
          )}
        </>
      ) : (
        <CatalogStatus unavailable />
      )}
    </div>
  );
}
