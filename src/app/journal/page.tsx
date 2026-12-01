import { pageMetadata } from "@/modules/seo/config";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { guides } from "@/modules/content/guides";
export const metadata = pageMetadata(
  "The creative journal",
  "Original practical guides to choosing digital resources, understanding licenses and preparing thoughtful digital products.",
  "/journal",
);
export default function Journal() {
  return (
    <div className="container marketplace-content">
      <div className="page-heading">
        <div className="eyebrow">NOTES FROM THE CREATIVE SIDE</div>
        <h1>
          A little inspiration.
          <br />A useful perspective.
        </h1>
        <p>
          Original, practical notes on choosing, using and making digital
          resources. Less noise. More consideration.
        </p>
      </div>
      <div className="journal-grid">
        {guides.map((g) => (
          <Link
            href={`/journal/${g.slug}`}
            className="journal-card"
            key={g.slug}
          >
            <div className={`journal-art journal-${g.tone}`}>
              <span>{g.cover}</span>
              <ArrowUpRight size={26} />
            </div>
            <div className="journal-meta">
              {g.category}
              <span>{g.minutes} MIN READ</span>
            </div>
            <h2 style={{ fontSize: 21, marginTop: 10 }}>{g.title}</h2>
            <p>{g.summary}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
