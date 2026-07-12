import type { Prisma } from "@sectionlab/database";

type SectionWithPublicRelations = Prisma.SectionGetPayload<{
  include: {
    category: true;
    media: true;
    versions: { orderBy: { publishedAt: "desc" } };
  };
}>;

const asStringArray = (value: unknown): string[] => (Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : []);

export function publicSectionCard(section: SectionWithPublicRelations) {
  const latest = section.versions.find((version) => version.publishedAt) ?? section.versions[0];
  const thumbnail = section.media.find((media) => media.type === "THUMBNAIL");
  return {
    id: section.id,
    slug: section.slug,
    name: section.name,
    shortDescription: section.shortDescription,
    category: section.category.name,
    priceMinor: section.priceMinor,
    compareAtPriceMinor: section.compareAtPriceMinor,
    currency: section.currency,
    isFree: section.isFree,
    isFeatured: section.isFeatured,
    badges: [section.isFree ? "Free" : null, section.isFeatured ? "Featured" : null].filter(Boolean),
    compatibility: asStringArray(section.compatibility),
    thumbnailUrl: thumbnail?.publicUrl ?? null,
    previewId: latest?.previewObjectKey ?? null,
    publishedAt: section.publishedAt?.toISOString() ?? null
  };
}

export function publicSectionDetail(section: SectionWithPublicRelations, related: ReturnType<typeof publicSectionCard>[] = []) {
  const latest = section.versions.find((version) => version.publishedAt) ?? section.versions[0];
  return {
    ...publicSectionCard(section),
    description: section.description,
    features: asStringArray(section.features),
    supportedTemplates: asStringArray(section.supportedTemplates),
    testedVersions: asStringArray(section.testedVersions),
    responsiveNotes: section.responsiveNotes,
    installationSummary: section.installationSummary,
    includedFiles: asStringArray(latest?.includedFiles),
    version: latest?.version ?? "0.0.0",
    changelog: latest?.changelog ?? "",
    licenseType: section.licenseType,
    supportDetails: section.supportDetails,
    gallery: section.media
      .filter((media) => media.type === "GALLERY" && media.publicUrl)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((media) => ({ url: media.publicUrl as string, alt: media.altText })),
    related
  };
}
