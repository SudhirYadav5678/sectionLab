import type { Metadata } from "next";
import { Search } from "lucide-react";
import { SectionCard } from "../../components/section-card";
import { getSections } from "../../lib/api";

export const metadata: Metadata = {
  title: "Browse sections",
  description: "Browse and preview Shopify theme sections before purchasing."
};

export default async function SectionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const data = await getSections(query);
  const activeFilters = Array.from(query.entries()).filter(([key]) => key !== "page");

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Catalog</p>
          <h1 className="font-display text-6xl font-semibold">Browse Shopify sections</h1>
          <p className="mt-3 max-w-2xl text-muted">Search, filter, preview, and buy versioned section packages. Catalog URLs are shareable.</p>
        </div>
        <form className="grid gap-2 rounded-card border border-line bg-white p-3 sm:grid-cols-[1fr_auto_auto]">
          <label className="relative">
            <span className="sr-only">Search sections</span>
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted" />
            <input name="q" defaultValue={typeof params.q === "string" ? params.q : ""} className="h-11 w-full rounded-control border border-line pl-9 pr-3" placeholder="Search name, description, tags" />
          </label>
          <select name="sort" defaultValue={typeof params.sort === "string" ? params.sort : "newest"} className="h-11 rounded-control border border-line bg-white px-3" aria-label="Sort sections">
            <option value="newest">Newest</option>
            <option value="featured">Featured</option>
            <option value="name">Name</option>
            <option value="price-asc">Price low to high</option>
            <option value="price-desc">Price high to low</option>
          </select>
          <button className="h-11 rounded-control bg-ink px-5 font-semibold text-white">Apply</button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {["hero", "announcement-bar", "product-information", "trust-badges", "faq", "image-gallery"].map((category) => (
          <a key={category} href={`/sections?category=${category}`} className="rounded-control border border-line bg-white px-3 py-2 text-sm capitalize hover:border-accent">
            {category.replaceAll("-", " ")}
          </a>
        ))}
        <a href="/sections?free=true" className="rounded-control border border-line bg-white px-3 py-2 text-sm hover:border-accent">Free</a>
      </div>

      {activeFilters.length > 0 ? (
        <div className="mt-5 flex flex-wrap gap-2">
          {activeFilters.map(([key, value]) => (
            <span key={key} className="rounded-control bg-accent px-3 py-1.5 text-sm font-semibold text-white">
              {key}: {value}
            </span>
          ))}
          <a href="/sections" className="rounded-control border border-line bg-white px-3 py-1.5 text-sm">Clear filters</a>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <div className="mt-12 rounded-card border border-line bg-white p-10 text-center">
          <h2 className="font-display text-4xl font-semibold">No sections match those filters</h2>
          <p className="mt-3 text-muted">Clear filters or search a broader phrase.</p>
        </div>
      ) : (
        <div id="previews" className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>
      )}
    </main>
  );
}
