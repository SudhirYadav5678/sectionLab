import { ArrowRight, Eye, ShieldCheck, Sparkles, Zap, type LucideIcon } from "lucide-react";
import { defaultCategories, siteConfig } from "@sectionlab/shared";
import { getSections } from "../lib/api";
import { ButtonLink } from "../components/button";
import { SectionCard } from "../components/section-card";

export default async function HomePage() {
  const sections = await getSections(new URLSearchParams("sort=featured&pageSize=4"));
  const benefits: Array<{ Icon: LucideIcon; title: string; body: string }> = [
    { Icon: ShieldCheck, title: "Secure delivery", body: "Source packages stay private until payment creates an entitlement." },
    { Icon: Eye, title: "Live previews", body: "Rendered artifacts show behavior without leaking Liquid packages." },
    { Icon: Zap, title: "Performance-minded", body: "Sections are versioned with explicit assets and install notes." },
    { Icon: Sparkles, title: "Theme settings", body: "Packages include editable schemas for Shopify theme customization." }
  ];

  return (
    <main>
      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.02fr_.98fr] lg:px-8 lg:py-20">
        <div className="flex flex-col justify-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[.16em] text-accent">Single-vendor section marketplace</p>
          <h1 className="mt-4 max-w-3xl font-display text-6xl font-semibold leading-[.95] sm:text-7xl lg:text-8xl">{siteConfig.copy.heroTitle}</h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted">{siteConfig.copy.heroBody}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/sections">
              {siteConfig.copy.primaryCta}
              <ArrowRight className="size-4" />
            </ButtonLink>
            <ButtonLink href="/sections#previews" variant="secondary">
              <Eye className="size-4" />
              {siteConfig.copy.secondaryCta}
            </ButtonLink>
          </div>
        </div>
        <div className="relative min-h-[520px] rounded-card border border-line bg-white p-4 shadow-quiet">
          <div className="grid h-full grid-rows-[auto_1fr] overflow-hidden rounded-control border border-line">
            <div className="flex items-center justify-between border-b border-line bg-paper px-4 py-3">
              <span className="font-mono text-xs uppercase tracking-[.14em] text-muted">Preview rail</span>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white">Sandboxed</span>
            </div>
            <div className="grid gap-4 p-4">
              {sections.items.slice(0, 2).map((section) => (
                <div key={section.id} className="grid grid-cols-[120px_1fr] gap-4 rounded-control border border-line p-3">
                  <div className="rounded-control bg-accent/10" />
                  <div>
                    <p className="font-display text-2xl font-semibold">{section.name}</p>
                    <p className="mt-2 text-sm leading-6 text-muted">{section.shortDescription}</p>
                    <div className="mt-4 h-2 w-3/4 rounded-full bg-line" />
                  </div>
                </div>
              ))}
              <div className="grid place-items-center rounded-control border border-dashed border-accent bg-accent/5 p-8 text-center">
                <p className="font-display text-3xl font-semibold">Preview first. Purchase second.</p>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted">Marketplace controls stay outside the sandboxed iframe, so preview code cannot intercept checkout.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-white/70 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            {defaultCategories.slice(0, 6).map((category) => (
              <a key={category} href={`/sections?category=${category.toLowerCase().replaceAll(" ", "-")}`} className="rounded-card border border-line bg-white p-4 font-semibold transition hover:border-accent">
                {category}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Featured and newest</p>
            <h2 className="font-display text-5xl font-semibold">Built for theme editors</h2>
          </div>
          <ButtonLink href="/sections" variant="secondary">View catalog</ButtonLink>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {sections.items.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>
      </section>

      <section id="how-it-works" className="bg-ink py-16 text-white">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
          {[
            ["Preview the section", "Inspect desktop, tablet, mobile, and custom widths inside an isolated iframe."],
            ["Purchase once", "Checkout totals are calculated by the backend from current PostgreSQL prices."],
            ["Download and install", "Entitled customers receive short-lived signed download URLs from private storage."]
          ].map(([title, body]) => (
            <div key={title} className="rounded-card border border-white/15 p-6">
              <h3 className="font-display text-3xl font-semibold">{title}</h3>
              <p className="mt-3 leading-7 text-white/70">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-16 sm:px-6 lg:grid-cols-4 lg:px-8">
        {benefits.map(({ Icon, title, body }) => (
          <div key={title} className="rounded-card border border-line bg-white p-5">
            <Icon className="size-6 text-accent" />
            <h3 className="mt-4 font-display text-2xl font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
          </div>
        ))}
      </section>

      <section id="faq" className="border-t border-line bg-white/70 py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-5xl font-semibold">FAQ</h2>
          {[
            ["Can customers see the source before purchase?", "No. Public pages and previews never return Liquid source, ZIP URLs, private object keys, or documentation archives."],
            ["Can I update a published section?", "Published versions are immutable. Updates create a new version while existing orders keep their purchased version reference."],
            ["Is this affiliated with Shopify?", siteConfig.brand.trademarkDisclaimer]
          ].map(([question, answer]) => (
            <details key={question} className="mt-5 rounded-card border border-line bg-white p-5">
              <summary className="cursor-pointer font-semibold">{question}</summary>
              <p className="mt-3 leading-7 text-muted">{answer}</p>
            </details>
          ))}
        </div>
      </section>
    </main>
  );
}
