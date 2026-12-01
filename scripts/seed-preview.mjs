import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const url = new URL(
  process.env.DATABASE_URL ?? "postgresql://unconfigured@invalid/none",
);
if (
  !["127.0.0.1", "localhost"].includes(url.hostname) ||
  process.env.APP_ENV === "production" ||
  process.env.CATALOG_MODE !== "preview"
)
  throw new Error(
    "Preview seed requires explicit preview mode and a local database",
  );
const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: url.toString() }),
});
const categories = [
  [
    "templates",
    "Templates",
    "A thoughtful starting point for your next big idea.",
    "panels",
  ],
  [
    "graphics",
    "Graphics & design",
    "Original shapes, textures and graphic collections.",
    "shapes",
  ],
  [
    "fonts",
    "Fonts & typography",
    "Type with character for work with personality.",
    "type",
  ],
  [
    "ui-kits",
    "UI kits & web",
    "Considered digital foundations, ready to make your own.",
    "layout",
  ],
  [
    "planners",
    "Planners & printables",
    "A little more intention for your everyday.",
    "book",
  ],
  [
    "mockups",
    "Mockups",
    "Give your next creation a beautiful first impression.",
    "layers",
  ],
];
const stores = [
  [
    "forme-studio",
    "Forme Studio",
    "Considered foundations for creative work. A fictional concept store used only in this development preview.",
  ],
  [
    "sunday-objects",
    "Sunday Objects",
    "Slower days, thoughtful design. A fictional concept store for testing discovery.",
  ],
  [
    "north-type",
    "North Type",
    "Expressive typography and digital tools. A fictional concept store, not an active seller.",
  ],
];
const products = [
  [
    "forme-brand-identity",
    "Forme — Brand identity kit",
    "templates",
    "forme-studio",
    3800,
    "brand",
    ["FIG", "PDF"],
    ["Figma", "Adobe Illustrator"],
    24,
    true,
    "A calm, editorial identity system with carefully composed layouts, a colour guide and reusable brand presentation pages.",
  ],
  [
    "sunday-social",
    "Sunday — Social media templates",
    "templates",
    "sunday-objects",
    2400,
    "social",
    ["CANVA", "PDF"],
    ["Canva"],
    36,
    true,
    "A warm collection of social layouts with generous typography and room for your story. Built around quiet moments and thoughtful details.",
  ],
  [
    "sora-interface",
    "Sora — Minimal website UI kit",
    "ui-kits",
    "forme-studio",
    4900,
    "ui",
    ["FIG"],
    ["Figma"],
    60,
    true,
    "A modular interface concept for considered digital brands, with responsive page layouts, a restrained component system and editable design tokens.",
  ],
  [
    "editorial-serif",
    "Éditorial — Modern serif typeface",
    "fonts",
    "north-type",
    2800,
    "font",
    ["OTF", "TTF"],
    ["Desktop publishing"],
    8,
    true,
    "An expressive type specimen concept combining high-contrast letterforms with an understated editorial sensibility.",
  ],
  [
    "quiet-days-planner",
    "Quiet days — Undated planner",
    "planners",
    "sunday-objects",
    1600,
    "planner",
    ["PDF"],
    ["PDF readers"],
    12,
    false,
    "A slower approach to planning: undated weekly layouts, gentle prompts and open spaces for what matters.",
  ],
  [
    "natural-paper-mockups",
    "The paper collection — Mockups",
    "mockups",
    "forme-studio",
    2200,
    "mockup",
    ["PSD", "JPG"],
    ["Adobe Photoshop"],
    10,
    false,
    "A natural-paper presentation concept with soft shadows, warm backgrounds and a focus on tactile simplicity.",
  ],
  [
    "botanical-shapes",
    "Botanica — Organic graphic shapes",
    "graphics",
    "sunday-objects",
    1800,
    "botanical",
    ["SVG", "PNG"],
    ["Figma", "Adobe Illustrator", "Canva"],
    32,
    false,
    "Playful botanical silhouettes and earthy graphic forms for compositions with a little more warmth.",
  ],
  [
    "studio-presentation",
    "Studio notes — Presentation kit",
    "templates",
    "north-type",
    3200,
    "presentation",
    ["PPTX", "PDF"],
    ["PowerPoint", "Google Slides"],
    40,
    false,
    "An editorial presentation concept designed for ideas worth sharing, with clean dividers and carefully paced story layouts.",
  ],
];
try {
  await db.$transaction(async (tx) => {
    for (const [index, [slug, name, description, icon]] of categories.entries())
      await tx.category.upsert({
        where: { slug },
        create: { slug, name, description, icon, position: index },
        update: {},
      });
    for (const [slug, name, description] of stores) {
      const seller = await tx.sellerAccount.upsert({
        where: { email: `${slug}@preview.invalid` },
        create: { email: `${slug}@preview.invalid`, status: "ACTIVE" },
        update: {},
      });
      await tx.store.upsert({
        where: { slug },
        create: { slug, name, description, active: true, sellerId: seller.id },
        update: {},
      });
    }
    for (const [
      index,
      [
        slug,
        title,
        categorySlug,
        storeSlug,
        priceMinor,
        art,
        formats,
        compatibility,
        includedFiles,
        featured,
        description,
      ],
    ] of products.entries()) {
      const category = await tx.category.findUniqueOrThrow({
        where: { slug: categorySlug },
      });
      const store = await tx.store.findUniqueOrThrow({
        where: { slug: storeSlug },
      });
      await tx.product.upsert({
        where: { slug },
        create: {
          slug,
          title,
          description,
          categoryId: category.id,
          storeId: store.id,
          priceMinor: BigInt(priceMinor),
          currency: "USD",
          previewPath: `/art/${art}.svg`,
          formats,
          compatibility,
          includedFiles,
          featured,
          isPreview: true,
          license:
            "Concept personal license — illustrative only. No downloadable product or usage rights are sold.",
          status: "PUBLISHED",
          approvedAt: new Date(),
          publishedAt: new Date(),
          createdAt: new Date(Date.now() - index * 3600000),
        },
        update: {},
      });
    }
  });
  console.log(
    "8 explicitly marked concept listings added to the isolated preview catalog. No real sellers, files or sales.",
  );
} finally {
  await db.$disconnect();
}
