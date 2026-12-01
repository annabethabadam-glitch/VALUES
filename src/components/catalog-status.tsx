import { Info, RefreshCw } from "lucide-react";
export function CatalogStatus({
  unavailable = false,
}: {
  unavailable?: boolean;
}) {
  return unavailable ? (
    <div className="catalog-status unavailable">
      <RefreshCw size={17} />
      <div>
        <strong>The catalog is taking a little pause.</strong>
        <p>
          We couldn’t connect to the catalog. Please refresh or come back
          shortly. No sample inventory has been substituted.
        </p>
      </div>
    </div>
  ) : (
    <div className="catalog-status">
      <Info size={15} />
      <span>
        Development preview · Original concept listings and illustrative USD
        prices. No real sellers, downloads or purchases. Saved collections stay
        on this browser.
      </span>
    </div>
  );
}
