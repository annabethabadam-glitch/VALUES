import Link from "next/link";
import Image from "next/image";
import type { ProductDto } from "@/modules/catalog/contracts";
import { formatPrice } from "@/modules/catalog/money";
import { SaveButton } from "./saved";
export function ProductCard({
  product,
  priority = false,
}: {
  product: ProductDto;
  priority?: boolean;
}) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link
          href={`/products/${product.slug}`}
          tabIndex={-1}
          aria-hidden="true"
        >
          <Image
            src={product.previewPath}
            alt=""
            width={800}
            height={600}
            priority={priority}
            className="product-image"
          />
        </Link>
        <SaveButton id={product.id} />
        {product.isPreview && (
          <span className="concept-badge">Concept preview</span>
        )}
      </div>
      <div className="product-meta">
        <Link href={`/stores/${product.store.slug}`} className="creator-name">
          {product.store.name}
        </Link>
        <span>{product.formats.slice(0, 2).join(" + ")}</span>
      </div>
      <h3>
        <Link href={`/products/${product.slug}`}>{product.title}</Link>
      </h3>
      <div className="product-bottom">
        <span>{product.category.name}</span>
        <span className="product-price">
          {formatPrice(product.priceMinor, product.currency)}
        </span>
      </div>
    </article>
  );
}
