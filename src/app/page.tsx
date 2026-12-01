import { Answers } from "@/components/answers";
import { Search } from "lucide-react";
import { reportCatalogFailure } from "@/platform/monitoring/report";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Sparkles,
  Fingerprint,
  Check,
} from "lucide-react";
import { searchCatalog, getCategories } from "@/modules/catalog/service";
import { ProductCard } from "@/components/product-card";
import { CategoryIcon } from "@/components/category-icon";
import { CatalogStatus } from "@/components/catalog-status";
import { Button } from "@/components/ui/button";
import { guides } from "@/modules/content/guides";
export const dynamic = "force-dynamic";
export default async function Home() {
  let data = null;
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  try {
    [data, categories] = await Promise.all([
      searchCatalog({ limit: 8 }),
      getCategories(),
    ]);
  } catch {
    reportCatalogFailure();
  }
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="tiny-star">✳</span> INDEPENDENT CREATIVITY.
              ENDLESS POSSIBILITY.
            </div>
            <h1>
              Good ideas.
              <br />
              Great resources.
              <br />
              <span>Your next creation.</span>
            </h1>
            <p>
              Discover thoughtfully designed digital goods from
              <br className="desktop-break" /> independent creators. Made to
              make it yours.
            </p>
            <form action="/marketplace" role="search" className="hero-search">
              <Search size={21} aria-hidden="true" />
              <input
                name="q"
                aria-label="Find digital products and designs"
                placeholder="Templates, fonts, your next big idea…"
                maxLength={100}
              />
              <button type="submit" aria-label="Search the marketplace">
                <ArrowUpRight size={22} />
              </button>
            </form>
            <div className="hero-quick-links">
              <span>Explore:</span>
              <Link href="/categories/templates">Templates</Link>
              <Link href="/categories/ui-kits">UI kits</Link>
              <Link href="/categories/fonts">Fonts</Link>
            </div>
            <div className="hero-buttons">
              <Button asChild>
                <Link href="/marketplace">
                  Explore the marketplace <ArrowUpRight size={17} />
                </Link>
              </Button>
              <Link className="text-link" href="/sell">
                Made something good? <ArrowRight size={16} />
              </Link>
            </div>
            <div className="hero-footnote">
              <span className="mini-line" /> A marketplace built around
              creativity.
            </div>
          </div>
          <div className="hero-art">
            <Image
              src="/art/hero.svg"
              width={1000}
              height={800}
              alt="Original editorial composition of botanical social templates, Forme brand stationery and North Type typography concepts"
              priority
            />
            <div className="hero-art-label">
              <span className="tiny-star">✳</span>
              <div>
                Small details.
                <br />
                <strong>Big possibilities.</strong>
              </div>
              <ArrowUpRight size={24} strokeWidth={1} />
            </div>
          </div>
        </div>
      </section>
      <div className="benefits container">
        <div>
          <Download size={19} />
          <span>
            Digital goods.<strong> No shipping, just creating.</strong>
          </span>
        </div>
        <div>
          <Fingerprint size={21} />
          <span>
            Independent minds.<strong> Original perspectives.</strong>
          </span>
        </div>
        <div>
          <Sparkles size={19} />
          <span>
            Thoughtfully curated.<strong> Ready for your ideas.</strong>
          </span>
        </div>
      </div>
      <section className="section container categories-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">FIND YOUR STARTING POINT</div>
            <h2>A little of what you’re looking for.</h2>
          </div>
          <Link className="text-link" href="/categories">
            All categories <ArrowRight size={16} />
          </Link>
        </div>
        <div className="category-grid">
          {categories.map((c, i) => (
            <Link
              href={`/categories/${c.slug}`}
              className={`category-item category-tone-${i}`}
              key={c.slug}
            >
              <div className="category-symbol">
                <CategoryIcon name={c.icon} />
              </div>
              <span>{c.name}</span>
              <ArrowUpRight size={13} />
            </Link>
          ))}
        </div>
        {!data && <CatalogStatus unavailable />}
      </section>
      <section className="section container featured-section" id="discover">
        <div className="section-heading">
          <div>
            <div className="eyebrow">THE GOOD FINDS</div>
            <h2>Your next “just what I needed.”</h2>
            <p>
              Considered resources. Fresh perspectives. Room to make them your
              own.
            </p>
          </div>
          <Link className="text-link" href="/marketplace">
            Explore all resources <ArrowRight size={16} />
          </Link>
        </div>
        <div className="collection-tabs">
          <Link href="/#discover" className="selected">
            Editor’s picks <span>↗</span>
          </Link>
          <Link href="/marketplace?sort=newest">New discoveries</Link>
          <Link href="/marketplace?category=templates">
            Creative essentials
          </Link>
          <Link href="/marketplace?maxPrice=2500">
            Under $25 <small>preview</small>
          </Link>
        </div>
        {data?.preview && <CatalogStatus />}
        <div className="product-grid">
          {data?.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
        {data && !data.products.length && (
          <div className="empty-state">
            <Sparkles />
            <h3>A little room for something good.</h3>
            <p>
              The marketplace is getting ready. Published resources will appear
              here.
            </p>
          </div>
        )}
        <div className="center-action">
          <Button variant="outline" asChild>
            <Link href="/marketplace">
              Find your next resource <ArrowRight size={16} />
            </Link>
          </Button>
        </div>
      </section>
      <section className="creator-section">
        <div className="container creator-inner">
          <div className="creator-visual" aria-hidden="true">
            <div className="creator-paper">
              <span>
                YOUR CREATIVE
                <br />
                NEXT CHAPTER
              </span>
              <strong>
                Made by you.
                <br />
                <em>
                  Found on
                  <br />
                  VALUES.
                </em>
              </strong>
              <span>INDEPENDENT IDEAS BELONG HERE. ↗</span>
            </div>
            <div className="creator-stamp">
              MAKE
              <br />
              <span>good</span>
              <br />
              THINGS
            </div>
          </div>
          <div className="creator-copy">
            <div className="eyebrow">FOR THE INDEPENDENT MINDS</div>
            <h2>
              You make the good stuff.
              <br />
              We’re building its home.
            </h2>
            <p>
              Turn your creativity into someone else’s starting point. A
              considered space for your digital products, your own storefront,
              and your next chapter.
            </p>
            <ul>
              <li>
                <Check size={16} /> Your work. Your creative identity.
              </li>
              <li>
                <Check size={16} /> Built for digital, not physical inventory.
              </li>
              <li>
                <Check size={16} /> A simpler way to share what you make.
              </li>
            </ul>
            <Button asChild>
              <Link href="/seller/products/new">
                Prepare a digital product <ArrowUpRight size={16} />
              </Link>
            </Button>
            <span className="creator-note">
              Seller onboarding is coming in the next development phase.
            </span>
          </div>
        </div>
      </section>
      <section className="section container journal-section">
        <div className="section-heading">
          <div>
            <div className="eyebrow">A LITTLE INSPIRATION GOES A LONG WAY</div>
            <h2>Notes from the creative side.</h2>
          </div>
          <Link className="text-link" href="/journal">
            Visit the journal <ArrowRight size={16} />
          </Link>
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
                <ArrowUpRight size={26} strokeWidth={1} />
              </div>
              <div className="journal-meta">
                {g.category}
                <span>{g.minutes} MIN READ</span>
              </div>
              <h3>{g.title}</h3>
              <p>{g.summary}</p>
            </Link>
          ))}
        </div>
      </section>
      <Answers />
      <section className="closing-note container">
        <span className="closing-star">✳</span>
        <p>
          For the things you’re dreaming of.
          <br />
          <strong>And the things you haven’t thought of yet.</strong>
        </p>
        <Link href="/marketplace" className="text-link">
          Go find your next idea <ArrowRight size={16} />
        </Link>
      </section>
    </>
  );
}
