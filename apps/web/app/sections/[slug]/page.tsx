import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Check, Download, ShoppingBag } from "lucide-react";
import { PreviewViewer } from "../../../components/preview-viewer";
import { SectionCard } from "../../../components/section-card";
import { ButtonLink } from "../../../components/button";
import { formatPrice, getSection } from "../../../lib/api";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const section = await getSection(slug);
  return {
    title: section?.name ?? "Section",
    description: section?.shortDescription
  };
}

export default async function SectionDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const section = await getSection(slug);
  if (!section) notFound();

  return (
    <main>
      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_.95fr] lg:px-8">
        <div className="relative aspect-[4/3] overflow-hidden rounded-card border border-line bg-white">
          {section.thumbnailUrl ? <Image src={section.thumbnailUrl} alt="" fill className="object-cover" priority /> : null}
        </div>
        <div className="flex flex-col justify-center">
          <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">{section.category}</p>
          <h1 className="mt-3 font-display text-6xl font-semibold leading-none">{section.name}</h1>
          <p className="mt-5 text-lg leading-8 text-muted">{section.shortDescription}</p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <span className="font-mono text-2xl font-semibold">{formatPrice(section.priceMinor, section.currency)}</span>
            {section.compareAtPriceMinor ? <span className="text-muted line-through">{formatPrice(section.compareAtPriceMinor, section.currency)}</span> : null}
            <span className="rounded-control border border-line bg-white px-3 py-1 text-sm">{section.licenseType}</span>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="#preview" className="bg-ink text-white hover:bg-accent">Preview section</ButtonLink>
            <ButtonLink href="/signin" variant="secondary">
              <ShoppingBag className="size-4" />
              {section.isFree ? "Get section" : "Buy now"}
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <PreviewViewer previewId={section.previewId} sectionName={section.name} />
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
        <div className="space-y-10">
          <div className="rounded-card border border-line bg-white p-6">
            <h2 className="font-display text-4xl font-semibold">Description</h2>
            <p className="mt-4 leading-8 text-muted">{section.description}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {section.features.map((feature) => (
              <div key={feature} className="flex gap-3 rounded-card border border-line bg-white p-4">
                <Check className="mt-1 size-5 shrink-0 text-accent" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
          <div className="rounded-card border border-line bg-white p-6">
            <h2 className="font-display text-4xl font-semibold">Install and support</h2>
            <dl className="mt-5 grid gap-5 md:grid-cols-2">
              <div><dt className="font-semibold">Supported templates</dt><dd className="mt-2 text-muted">{section.supportedTemplates.join(", ")}</dd></div>
              <div><dt className="font-semibold">Theme compatibility</dt><dd className="mt-2 text-muted">{section.compatibility.join(", ")}</dd></div>
              <div><dt className="font-semibold">Tested versions</dt><dd className="mt-2 text-muted">{section.testedVersions.join(", ")}</dd></div>
              <div><dt className="font-semibold">Version</dt><dd className="mt-2 text-muted">{section.version}</dd></div>
              <div className="md:col-span-2"><dt className="font-semibold">Responsive notes</dt><dd className="mt-2 text-muted">{section.responsiveNotes}</dd></div>
              <div className="md:col-span-2"><dt className="font-semibold">Installation summary</dt><dd className="mt-2 text-muted">{section.installationSummary}</dd></div>
              <div className="md:col-span-2"><dt className="font-semibold">Support</dt><dd className="mt-2 text-muted">{section.supportDetails}</dd></div>
            </dl>
          </div>
          <div className="rounded-card border border-line bg-white p-6">
            <h2 className="font-display text-4xl font-semibold">Included files</h2>
            <ul className="mt-4 grid gap-2 font-mono text-sm text-muted">
              {section.includedFiles.map((file) => <li key={file}>{file}</li>)}
            </ul>
          </div>
          <div className="rounded-card border border-line bg-white p-6">
            <h2 className="font-display text-4xl font-semibold">Changelog</h2>
            <p className="mt-4 text-muted">{section.changelog}</p>
          </div>
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-card border border-line bg-white p-5 shadow-quiet">
            <p className="font-mono text-xs uppercase tracking-[.14em] text-accent">One-time purchase</p>
            <p className="mt-2 font-display text-4xl font-semibold">{formatPrice(section.priceMinor, section.currency)}</p>
            <p className="mt-3 text-sm leading-6 text-muted">Download access is granted only after verified payment or free checkout fulfillment.</p>
            <ButtonLink href="/signin" className="mt-5 w-full">
              <Download className="size-4" />
              Continue to checkout
            </ButtonLink>
          </div>
        </aside>
      </section>

      {section.related.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="font-display text-5xl font-semibold">Related sections</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {section.related.map((related) => <SectionCard key={related.id} section={related} />)}
          </div>
        </section>
      ) : null}
    </main>
  );
}
