import { ShoppingCart, UserRound } from "lucide-react";
import { siteConfig } from "@sectionlab/shared";
import { ButtonLink } from "./button";

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/92 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <a href="/" className="flex items-center gap-3" aria-label={`${siteConfig.brand.name} home`}>
          <span className="grid size-10 place-items-center rounded-control bg-ink font-mono text-sm font-semibold text-white">{siteConfig.brand.logoMark}</span>
          <span className="font-display text-2xl font-semibold">{siteConfig.brand.name}</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex">
          <a href="/sections">Browse Sections</a>
          <a href="/sections?sort=featured">Categories</a>
          <a href="/#how-it-works">How It Works</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink href="/signin" variant="ghost" aria-label="Sign in">
            <UserRound className="size-4" />
            <span className="hidden sm:inline">Sign In</span>
          </ButtonLink>
          <ButtonLink href="/cart" variant="secondary" aria-label="Cart">
            <ShoppingCart className="size-4" />
            <span className="hidden sm:inline">Cart</span>
          </ButtonLink>
        </div>
      </div>
    </header>
  );
}
