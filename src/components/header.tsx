"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Search,
  Heart,
  UserRound,
  ArrowUpRight,
  Menu,
  X,
  ChevronDown,
  Upload,
  Sun,
  Moon,
} from "lucide-react";
import { Dialog } from "radix-ui";
import { SavedCount } from "./saved";
import { useHydrated } from "./use-hydrated";
export function Header() {
  const path = usePathname();
  const hydrated = useHydrated();
  return (
    <>
      <div className="announcement">
        <span>A little inspiration. A world of possibility.</span>
        <Link href="/sell">
          Meet your next chapter <ArrowUpRight size={12} />
        </Link>
      </div>
      <header className="site-header">
        <div className="header-main container">
          <Link className="wordmark" href="/" aria-label="VALUES home">
            VALUES<span className="wordmark-star">✳</span>
          </Link>
          <form action="/marketplace" className="header-search" role="search">
            <Search size={18} strokeWidth={1.5} />
            <input
              name="q"
              aria-label="Search digital products"
              placeholder="Search for your next great idea"
              maxLength={100}
            />
            <kbd>↵</kbd>
          </form>
          <div className="header-actions">
            <Link className="seller-link" href="/seller/products/new">
              <Upload size={15} /> Upload a design
            </Link>
            <span className="theme-indicator" title="Theme follows your device">
              <Sun className="theme-light-icon" size={17} />
              <Moon className="theme-dark-icon" size={17} />
              <span>Device theme</span>
            </span>
            <span className="action-divider" />
            <Link
              href="/saved"
              className="icon-link"
              aria-label="Saved collection"
            >
              <Heart size={21} strokeWidth={1.5} />
              <SavedCount />
            </Link>
            <Link
              href="/login"
              className="icon-link account-link"
              aria-label="Log in or sign up"
            >
              <UserRound size={21} strokeWidth={1.5} />
              <span className="account-link-text">Log in</span>
            </Link>
            <Dialog.Root>
              <Dialog.Trigger asChild>
                <button
                  disabled={!hydrated}
                  className="icon-link mobile-menu-button"
                  aria-label="Open navigation"
                >
                  <Menu size={23} />
                </button>
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="dialog-overlay" />
                <Dialog.Content className="mobile-menu">
                  <div className="mobile-menu-heading">
                    <Dialog.Title className="wordmark">VALUES</Dialog.Title>
                    <Dialog.Close
                      aria-label="Close navigation"
                      className="icon-link"
                    >
                      <X />
                    </Dialog.Close>
                  </div>
                  <Dialog.Description>
                    Discover something worth creating.
                  </Dialog.Description>
                  {[
                    ["/marketplace", "Explore marketplace"],
                    ["/categories", "All categories"],
                    ["/journal", "The creative journal"],
                    ["/saved", "Saved collection"],
                    ["/seller/products/new", "Upload a design"],
                    ["/sell", "Sell on VALUES"],
                    ["/login", "Log in"],
                    ["/signup", "Sign up"],
                  ].map(([href, title]) => (
                    <Dialog.Close asChild key={href}>
                      <Link href={href}>
                        {title}
                        <ArrowUpRight size={18} />
                      </Link>
                    </Dialog.Close>
                  ))}
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
          </div>
        </div>
        <nav className="category-nav container" aria-label="Main navigation">
          <Link
            href="/categories"
            className={path === "/categories" ? "active" : ""}
          >
            <Menu size={15} /> All categories <ChevronDown size={12} />
          </Link>
          <div className="nav-divider" />
          <Link href="/marketplace?category=templates">Templates</Link>
          <Link href="/marketplace?category=graphics">Graphics & design</Link>
          <Link href="/marketplace?category=fonts">Fonts</Link>
          <Link href="/marketplace?category=ui-kits">UI kits & web</Link>
          <Link href="/marketplace?category=planners">
            Planners & printables
          </Link>
          <Link href="/marketplace?category=mockups">Mockups</Link>
          <Link className="journal-nav" href="/journal">
            The journal <ArrowUpRight size={13} />
          </Link>
        </nav>
      </header>
    </>
  );
}
