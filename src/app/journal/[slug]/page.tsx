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
  return {
    title: guide?.title ?? "Article not found",
    description: guide?.summary,
  };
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
