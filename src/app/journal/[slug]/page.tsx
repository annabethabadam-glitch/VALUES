import {
  pageMetadata,
  breadcrumbSchema,
  canonicalUrl,
} from "@/modules/seo/config";
import { JsonLd } from "@/components/seo/json-ld";
import Link from "next/link";
import { notFound } from "next/navigation";
import { guides } from "@/modules/content/guides";
export function generateStaticParams() {
  return guides.map((g) => ({ slug: g.slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  return pageMetadata(
    guide?.title ?? "Article not found",
    guide?.summary ?? "Practical guides for digital creativity.",
    `/journal/${encodeURIComponent(slug)}`,
    { private: !guide },
  );
}
export default async function Guide({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guides.find((g) => g.slug === slug);
  if (!guide) notFound();
  return (
    <article className="prose-page">
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "The journal", path: "/journal" },
          { name: guide.title, path: `/journal/${guide.slug}` },
        ])}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: guide.title,
          description: guide.summary,
          mainEntityOfPage: canonicalUrl(`/journal/${guide.slug}`),
          inLanguage: "en",
          author: {
            "@type": "Organization",
            name: "VALUES Editorial",
            url: canonicalUrl("/journal"),
          },
          publisher: {
            "@type": "Organization",
            name: "VALUES",
            url: canonicalUrl("/"),
          },
        }}
      />

      <div className="breadcrumbs">
        <Link href="/journal">The journal</Link>
        <span>/</span>
        {guide.category}
      </div>
      <div className="eyebrow">
        {guide.category.toUpperCase()} · {guide.minutes} MIN READ · VALUES
        EDITORIAL
      </div>
      <h1>{guide.title}</h1>
      <p className="intro">{guide.summary}</p>
      {guide.sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <p>{s.body}</p>
        </section>
      ))}
      <Link href="/journal" className="button button-outline">
        More from the creative side
      </Link>
    </article>
  );
}
