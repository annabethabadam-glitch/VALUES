import { pageMetadata } from "@/modules/seo/config";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
export const metadata = pageMetadata(
  "A home for your digital products",
  "Learn about selling digital products on VALUES. Prepare files, clear previews and license details before seller onboarding opens.",
  "/sell",
);
export default function Sell() {
  return (
    <article className="prose-page">
      <div className="eyebrow">FOR INDEPENDENT MINDS</div>
      <h1>
        Your creativity deserves
        <br />a considered home.
      </h1>
      <p className="intro">
        VALUES is being built for the people who make useful, beautiful digital
        things — and the people ready to make something with them.
      </p>
      <h2>Digital, from the beginning.</h2>
      <p>
        Templates, typefaces, UI kits, printables, graphics and creative
        resources. Not shipping labels, stockrooms or physical inventory. We’re
        shaping a simpler seller experience around the way digital creators
        actually work.
      </p>
      <h2>Your store. Your perspective.</h2>
      <p>
        The planned seller experience includes your own storefront, a reviewed
        product catalog, versioned files, clear license information and
        transparent earnings. Sellers will register separately from buyers and
        complete an approval process before publishing.
      </p>
      <h2>Start with a local product draft.</h2>
      <p>
        Attach real product files and design previews, select a category and
        save your work on this device. Nothing is uploaded to VALUES or made
        public. Browser storage is temporary, so keep your original files.
      </p>
      <Link href="/seller/products/new" className="button button-primary">
        Prepare a digital product <ArrowRight size={15} />
      </Link>
      <h2>What to prepare</h2>
      <ul>
        <li>Your store name, description and original visual identity.</li>
        <li>
          Files you have the legal right to distribute, with clear formats and
          software requirements.
        </li>
        <li>
          Accurate previews and a plain-language description of what is
          included.
        </li>
        <li>
          License terms, help instructions and a sensible version history.
        </li>
      </ul>
      <h2>Onboarding isn’t open yet.</h2>
      <p>
        We are implementing the marketplace in reviewed increments. Development
        seller registration and email-verified login are available, but they do
        not approve a seller application. Cloud file uploads, commissions and
        payouts are not active in this build. No seller information is collected
        by this page, and no payment or earnings promises are made.
      </p>
      <Link
        href="/journal/digital-product-checklist"
        className="button button-primary"
      >
        Prepare your first digital product <ArrowRight size={15} />
      </Link>
      <p>
        <Link href="/about#development" className="text-link">
          Read our development status
        </Link>
      </p>
    </article>
  );
}
