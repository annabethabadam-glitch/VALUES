import { marketplaceAnswers } from "@/modules/seo/answers";
import { JsonLd } from "./seo/json-ld";
export function Answers() {
  return (
    <section
      className="section container answers-section"
      aria-labelledby="answers-heading"
    >
      <div className="section-heading">
        <div>
          <div className="eyebrow">A FEW USEFUL ANSWERS</div>
          <h2 id="answers-heading">Good to know, before you create.</h2>
          <p>
            Clear answers about the marketplace and this development preview.
          </p>
        </div>
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: marketplaceAnswers.map((a) => ({
            "@type": "Question",
            name: a.question,
            acceptedAnswer: { "@type": "Answer", text: a.answer },
          })),
        }}
      />
      <div className="answers-grid">
        {marketplaceAnswers.map((a) => (
          <details key={a.question}>
            <summary>{a.question}</summary>
            <p>{a.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
