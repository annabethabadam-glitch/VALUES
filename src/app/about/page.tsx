import { pageMetadata } from "@/modules/seo/config";
import Link from "next/link";
export const metadata = pageMetadata(
  "Built around creativity",
  "Learn what VALUES is building, how the development preview works, and how browser-local saved collections protect your account privacy.",
  "/about",
);
export default function About() {
  return (
    <article className="prose-page">
      <div className="eyebrow">DISCOVER. CREATE. EXCHANGE.</div>
      <h1>
        Good things begin
        <br />
        with creative people.
      </h1>
      <p className="intro">
        VALUES is an independent digital marketplace in development, built
        around a simple idea: your next creation shouldn’t have to start from
        nothing.
      </p>
      <h2>Useful resources. Original perspectives.</h2>
      <p>
        We’re making a space for independent creators to share digital resources
        with people who value their work. Thoughtful discovery, visible licenses
        and a digital-first seller experience guide the product.
      </p>
      <h2 id="development">An honest work in progress.</h2>
      <p>
        This first full-stack increment implements public catalog discovery,
        database-backed categories/search/filtering, product and store pages, a
        browser-local inspiration board, and original educational articles.
      </p>
      <p>
        All concept listings are labeled. Store names are fictional, artwork is
        original to this development build, and USD prices are illustrative
        rather than a selected launch currency. There are no real sellers,
        downloadable assets, purchase transactions or verified customer reviews.
      </p>
      <p>
        Seller approval, moderation operations, private file delivery, payments,
        seller finance, referrals and support messaging remain future
        increments. We will not accept payments until the required security,
        provider and legal checks are complete.
      </p>
      <h2 id="privacy">Privacy in this preview.</h2>
      <p>
        Development buyer/seller registration and separate staff authentication
        are now available when configured. Verification and recovery emails are
        prepared in a private local folder for operator delivery; no external
        mail service is connected. There is no marketing signup. If you save a
        concept listing, a small list of public resource identifiers is kept in
        your browser storage. No password, payment information or private token
        is stored there. You can remove individual saves or clear browser site
        data at any time.
      </p>
      <p>
        Optional Sentry error reporting is coded but disabled without configured
        DSNs. Event request/user/context data is discarded by the current
        privacy hook; no external ingestion or alert delivery has been verified.
        Legal policies, company contact details and consent requirements need
        owner review before commercial launch.
      </p>
      <h2>Make something your own.</h2>
      <p>
        While the marketplace is taking shape, explore the concepts and our
        practical, original guides. They are starting points, not promises of an
        available commercial service.
      </p>
      <Link href="/marketplace" className="button button-primary">
        Explore the creative direction
      </Link>
    </article>
  );
}
