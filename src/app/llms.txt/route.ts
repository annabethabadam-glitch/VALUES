import { canonicalUrl } from "@/modules/seo/config";
export function GET() {
  const body = `# VALUES\n\n> VALUES is an independent digital-products marketplace in development.\n\nThe development preview contains clearly labeled concepts, not purchasable inventory. No payments, verified reviews or purchased-file downloads are active. Creator drafts remain on the user's device, not in cloud storage.\n\n## Public resources\n- [About VALUES](${canonicalUrl("/about")}): product purpose and development status.\n- [Categories](${canonicalUrl("/categories")}): creative resource families.\n- [Marketplace answers](${canonicalUrl("/")}#answers-heading): visible answers about capabilities and limitations.\n- [Creative journal](${canonicalUrl("/journal")}): original educational articles.\n- [Choosing resources](${canonicalUrl("/journal/choosing-digital-resources")}): formats, compatibility and selection.\n- [Licensing basics](${canonicalUrl("/journal/licensing-basics")}): educational guidance, not legal advice.\n- [Product checklist](${canonicalUrl("/journal/digital-product-checklist")}): preparing a digital product.\n\n## Important distinctions\nConcept prices are illustrative USD, not a chosen launch currency. Private account, creator draft and API routes are not public editorial resources. Search ranking and AI citation are not guaranteed.\n`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
