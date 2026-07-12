export type JsonObject = Record<string, unknown>;

export type PublicSectionCard = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  category: string;
  priceMinor: number;
  compareAtPriceMinor: number | null;
  currency: string;
  isFree: boolean;
  isFeatured: boolean;
  badges: string[];
  compatibility: string[];
  thumbnailUrl: string | null;
  previewId: string | null;
  publishedAt: string | null;
};

export type PublicSectionDetail = PublicSectionCard & {
  description: string;
  features: string[];
  supportedTemplates: string[];
  testedVersions: string[];
  responsiveNotes: string;
  installationSummary: string;
  includedFiles: string[];
  version: string;
  changelog: string;
  licenseType: string;
  supportDetails: string;
  gallery: Array<{ url: string; alt: string }>;
  related: PublicSectionCard[];
};

export type SessionUser = {
  id: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
  emailVerified: boolean;
  mfaEnabled: boolean;
};
