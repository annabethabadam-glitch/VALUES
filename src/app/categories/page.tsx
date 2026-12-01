import { pageMetadata } from "@/modules/seo/config";
import { reportCatalogFailure } from "@/platform/monitoring/report";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCategories } from "@/modules/catalog/service";
import { CategoryIcon } from "@/components/category-icon";
import { CatalogStatus } from "@/components/catalog-status";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Browse digital product categories",
  "Explore digital templates, graphics, typography, UI kits, planners, printables and mockups. Find compatible creative resources by category.",
  "/categories",
);
export default async function Categories() {
  let categories = null;
  try {
    categories = await getCategories();
  } catch {
    reportCatalogFailure();
  }
  return (
    <div className="container">
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>Categories
        </div>
        <div className="eyebrow">FOLLOW YOUR CURIOSITY</div>
        <h1>A place for your next idea.</h1>
        <p>
          From the first sketch to the finishing detail. Find a starting point
          that feels like you.
        </p>
      </div>
      {categories ? (
        <div className="category-browser">
          {categories.map((c) => (
            <Link href={`/categories/${c.slug}`} key={c.slug}>
              <CategoryIcon name={c.icon} />
              <h2>{c.name}</h2>
              <p>{c.description}</p>
              <span>
                Explore resources <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <CatalogStatus unavailable />
      )}
    </div>
  );
}
