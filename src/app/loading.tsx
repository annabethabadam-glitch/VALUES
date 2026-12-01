export default function Loading() {
  return (
    <div
      className="container loading-skeleton"
      role="status"
      aria-label="Loading resources"
    >
      <div className="skeleton-bar" />
      <div className="product-grid">
        {[0, 1, 2, 3].map((i) => (
          <div className="skeleton-card" key={i} />
        ))}
      </div>
    </div>
  );
}
