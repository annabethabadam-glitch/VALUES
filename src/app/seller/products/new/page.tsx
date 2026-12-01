import Link from "next/link";
import { CreatorWorkspace } from "@/components/creator-workspace";
import { getCategories } from "@/modules/catalog/service";
import { pageMetadata } from "@/modules/seo/config";
import { reportCatalogFailure } from "@/platform/monitoring/report";
export const dynamic = "force-dynamic";
export const metadata = pageMetadata(
  "Prepare a digital product — Creator workspace",
  "Attach digital product files and design previews, select a category and save a local product draft on your device. Cloud upload and publishing are not active.",
  "/seller/products/new",
  { private: true },
);
export default async function NewProduct() {
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  try {
    categories = await getCategories();
  } catch {
    reportCatalogFailure();
  }
  return (
    <div className="container upload-page">
      <div className="page-heading">
        <div className="breadcrumbs">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/sell">For creators</Link>
          <span>/</span>Prepare a product
        </div>
        <div className="eyebrow">GOOD THINGS START WITH YOUR IDEAS</div>
        <h1>A new home for what you make.</h1>
        <p>
          Attach your digital products and design previews, pick a category, and
          shape your next resource. This workspace saves drafts on your device —
          it does not publish or upload files to the cloud.
        </p>
      </div>
      {!categories.length && (
        <div className="workspace-error" role="alert">
          Categories are unavailable. You can inspect this workspace, but saving
          is disabled until the catalog reconnects.
        </div>
      )}
      <CreatorWorkspace categories={categories} />
    </div>
  );
}
