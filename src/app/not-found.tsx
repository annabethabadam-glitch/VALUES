import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container empty-state">
      <div className="eyebrow">A SMALL DETOUR · 404</div>
      <h1>Something good is still out there.</h1>
      <p>
        This page isn’t available. The resource may not be published, or the
        link may have changed.
      </p>
      <Link href="/marketplace" className="button button-primary">
        Back to the marketplace
      </Link>
    </div>
  );
}
