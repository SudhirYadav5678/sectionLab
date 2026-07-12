import Image from "next/image";
import { Eye, ShoppingBag } from "lucide-react";
import type { PublicSectionCard } from "@sectionlab/shared";
import { formatPrice } from "../lib/api";
import { ButtonLink } from "./button";

export function SectionCard({ section }: { section: PublicSectionCard }) {
  return (
    <article className="group overflow-hidden rounded-card border border-line bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-quiet">
      <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-paper">
        {section.thumbnailUrl ? (
          <Image src={section.thumbnailUrl} alt="" fill className="object-cover transition duration-300 group-hover:scale-[1.02]" sizes="(max-width: 768px) 100vw, 33vw" />
        ) : null}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          {section.badges.map((badge) => (
            <span key={badge} className="rounded-control bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">
              {badge}
            </span>
          ))}
        </div>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-2xl font-semibold leading-tight">{section.name}</h3>
            <p className="whitespace-nowrap font-mono text-sm font-semibold">{formatPrice(section.priceMinor, section.currency)}</p>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted">{section.shortDescription}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted">
          <span className="rounded-control border border-line px-2 py-1">{section.category}</span>
          {section.compatibility.slice(0, 2).map((item) => (
            <span key={item} className="rounded-control border border-line px-2 py-1">
              {item}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <ButtonLink href={`/sections/${section.slug}#preview`} className="bg-ink text-white hover:bg-accent" aria-label={`Preview ${section.name}`}>
            <Eye className="size-4" />
            Preview
          </ButtonLink>
          <ButtonLink href={`/sections/${section.slug}`} variant="secondary" aria-label={`View ${section.name} details`}>
            Details
          </ButtonLink>
        </div>
        <ButtonLink href={`/sections/${section.slug}?buy=now`} variant="ghost" className="w-full border-line" aria-label={`Buy ${section.name}`}>
          <ShoppingBag className="size-4" />
          {section.isFree ? "Get section" : "Buy now"}
        </ButtonLink>
      </div>
    </article>
  );
}
