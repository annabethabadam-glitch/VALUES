import type { Metadata, Viewport } from "next";
import { pageMetadata, siteOrigin, canonicalUrl } from "@/modules/seo/config";
import { JsonLd } from "@/components/seo/json-ld";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "./globals.css";
import "./glass.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
export const metadata: Metadata = {
  ...pageMetadata(
    "VALUES — Digital products, design assets & creative resources",
    "Discover digital templates, graphics, fonts, UI kits, printables and mockups on VALUES, an independent creative marketplace in development.",
    "/",
  ),
  metadataBase: new URL(siteOrigin()),
  title: {
    default: "VALUES — Digital products & creative resources",
    template: "%s | VALUES",
  },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2effc" },
    { media: "(prefers-color-scheme: dark)", color: "#101526" },
  ],
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "Organization",
                "@id": `${canonicalUrl("/")}#organization`,
                name: "VALUES",
                url: canonicalUrl("/"),
                description:
                  "An independent digital-products marketplace in development.",
              },
              {
                "@type": "WebSite",
                "@id": `${canonicalUrl("/")}#website`,
                name: "VALUES",
                url: canonicalUrl("/"),
                inLanguage: "en",
                publisher: { "@id": `${canonicalUrl("/")}#organization` },
              },
            ],
          }}
        />
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
