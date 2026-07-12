import type { MetadataRoute } from "next";
import { siteConfig } from "@sectionlab/shared";
import { demoSections } from "../lib/api";

export default function sitemap(): MetadataRoute.Sitemap {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return [
    { url: appUrl, lastModified: new Date() },
    { url: `${appUrl}/sections`, lastModified: new Date() },
    ...demoSections.map((section) => ({ url: `${appUrl}/sections/${section.slug}`, lastModified: new Date(section.publishedAt ?? Date.now()) })),
    ...siteConfig.legalPages.map((page) => ({ url: `${appUrl}/legal/${page.slug}`, lastModified: new Date() }))
  ];
}
