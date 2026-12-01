import Link from "next/link";
export const metadata = { title: "Buyer accounts — coming next" };
export default function Login() {
  return (
    <article className="prose-page">
      <div className="eyebrow">YOUR CREATIVE CORNER</div>
      <h1>
        A little space for
        <br />
        your next chapter.
      </h1>
      <p className="intro">
        Buyer accounts are the next foundation we’re building.
      </p>
      <h2>No sign-in is available yet.</h2>
      <p>
        Secure buyer and seller authentication will use separate account
        boundaries. We haven’t added a placeholder sign-in form that collects
        passwords without a working service. Purchases, a private download
        library and referral rewards will arrive only after the required backend
        controls are tested.
      </p>
      <h2>Keep your inspiration close.</h2>
      <p>
        You can already save public concepts to a collection in this browser. It
        isn’t an account wishlist and won’t sync across devices.
      </p>
      <Link href="/saved" className="button button-primary">
        Open your local collection
      </Link>
      <p>
        <Link className="text-link" href="/marketplace">
          Or keep exploring the marketplace
        </Link>
      </p>
    </article>
  );
}
