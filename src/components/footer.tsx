import Link from "next/link";
import { ArrowUpRight, Globe2 } from "lucide-react";
export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Link href="/" className="wordmark">
            VALUES<span className="wordmark-star">✳</span>
          </Link>
          <p>
            Good things, made by creative people.
            <br />A little more possibility for everyone.
          </p>
          <span className="footer-tagline">Discover. Create. Exchange.</span>
        </div>
        <div>
          <h3>Explore</h3>
          <Link href="/marketplace">The marketplace</Link>
          <Link href="/categories">Browse categories</Link>
          <Link href="/saved">Your collection</Link>
          <Link href="/journal">The creative journal</Link>
        </div>
        <div>
          <h3>For creators</h3>
          <Link href="/seller/products/new">
            Prepare a digital product <ArrowUpRight size={12} />
          </Link>
          <Link href="/sell">
            Sell on VALUES <ArrowUpRight size={12} />
          </Link>
          <Link href="/journal/licensing-basics">Understanding licenses</Link>
          <Link href="/journal/digital-product-checklist">
            A better product listing
          </Link>
        </div>
        <div>
          <h3>A little about us</h3>
          <Link href="/about">Our story</Link>
          <Link href="/about#development">Development & transparency</Link>
          <Link href="/about#privacy">Privacy in this preview</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>
          © {new Date().getUTCFullYear()} VALUES. Built around creativity.
        </span>
        <span>
          <Globe2 size={14} /> English <span className="footer-dot">·</span> A
          global creative perspective
        </span>
      </div>
    </footer>
  );
}
