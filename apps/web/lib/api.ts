import type { PublicSectionCard, PublicSectionDetail } from "@sectionlab/shared";

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? process.env.API_URL ?? "http://localhost:4000";

export const demoSections: PublicSectionCard[] = [
  {
    id: "demo-atelier",
    slug: "atelier-split-hero",
    name: "Atelier Split Hero",
    shortDescription: "A refined launch hero with editorial media, dual CTAs, and mobile-first art direction.",
    category: "Hero",
    priceMinor: 2900,
    compareAtPriceMinor: 3900,
    currency: "USD",
    isFree: false,
    isFeatured: true,
    badges: ["Featured", "New"],
    compatibility: ["Online Store 2.0", "Dawn 14+"],
    thumbnailUrl: "/demo/atelier-hero.svg",
    previewId: "atelier-split-hero",
    publishedAt: new Date().toISOString()
  },
  {
    id: "demo-ribbon",
    slug: "assurance-ribbon",
    name: "Assurance Ribbon",
    shortDescription: "A free trust badge strip for shipping, returns, secure checkout, and support promises.",
    category: "Trust badges",
    priceMinor: 0,
    compareAtPriceMinor: null,
    currency: "USD",
    isFree: true,
    isFeatured: true,
    badges: ["Free", "Featured"],
    compatibility: ["Online Store 2.0", "Dawn 13+"],
    thumbnailUrl: "/demo/assurance-ribbon.svg",
    previewId: "assurance-ribbon",
    publishedAt: new Date().toISOString()
  }
];

export async function apiGet<T>(path: string, fallback: T, init?: RequestInit): Promise<T> {
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      ...init,
      next: { revalidate: 120, ...(init?.next ?? {}) }
    });
    if (!response.ok) return fallback;
    const envelope = (await response.json()) as { data: T };
    return envelope.data;
  } catch {
    return fallback;
  }
}

export function formatPrice(priceMinor: number, currency: string) {
  if (priceMinor === 0) return "Free";
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(priceMinor / 100);
}

export async function getSections(searchParams?: URLSearchParams) {
  const query = searchParams?.toString();
  return apiGet<{ items: PublicSectionCard[]; total: number; page: number; pageSize: number }>(
    `/api/sections${query ? `?${query}` : ""}`,
    { items: demoSections, total: demoSections.length, page: 1, pageSize: 12 }
  );
}

export async function getSection(slug: string): Promise<PublicSectionDetail | null> {
  const fallback = demoSections.find((section) => section.slug === slug);
  if (!fallback) return null;
  return apiGet<PublicSectionDetail | null>(`/api/sections/${slug}`, {
    ...fallback,
    description:
      "A polished Shopify section package with theme editor settings, responsive behavior, installation notes, changelog, and entitlement-based downloads after purchase.",
    features: ["Theme editor schema", "Responsive settings", "Accessible controls", "Performance-conscious assets"],
    supportedTemplates: ["index", "page", "product"],
    testedVersions: ["Dawn 14.0", "Refresh 15.0"],
    responsiveNotes: "Preview across desktop, tablet, mobile, and custom widths before purchase.",
    installationSummary: "Upload the Liquid section and included assets, then add it from the Shopify theme editor.",
    includedFiles: ["sections/section.liquid", "assets/section.css", "README.md", "LICENSE.txt", "manifest.json"],
    version: "1.0.0",
    changelog: "Initial release.",
    licenseType: fallback.isFree ? "Free single-store license" : "Single-store commercial license",
    supportDetails: "Includes installation guidance and bug-fix support for the purchased version.",
    gallery: [{ url: fallback.thumbnailUrl ?? "/demo/atelier-hero.svg", alt: `${fallback.name} preview` }],
    related: demoSections.filter((section) => section.slug !== slug)
  });
}
