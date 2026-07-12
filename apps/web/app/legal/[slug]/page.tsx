import { siteConfig } from "@sectionlab/shared";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return siteConfig.legalPages.map((page) => ({ slug: page.slug }));
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = siteConfig.legalPages.find((item) => item.slug === slug);
  if (!page) notFound();
  const legalPage = page;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">Editable policy</p>
      <h1 className="font-display text-6xl font-semibold">{legalPage.title}</h1>
      <div className="mt-8 space-y-5 rounded-card border border-line bg-white p-6 leading-8 text-muted">
        <p>This page is operator-editable policy content. Review legal, refund, privacy, cookie, tax, and license terms with qualified professionals before launch.</p>
        <p>{siteConfig.brand.trademarkDisclaimer}</p>
        <p>Do not claim digital purchases are non-refundable in every jurisdiction unless qualified counsel confirms the policy for the markets where the store operates.</p>
      </div>
    </main>
  );
}
