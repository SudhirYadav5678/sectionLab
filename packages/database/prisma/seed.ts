import { prisma } from "../src/index.js";
import { defaultCategories, siteConfig } from "@sectionlab/shared";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

async function main() {
  const categories = await Promise.all(
    defaultCategories.map((name, index) =>
      prisma.category.upsert({
        where: { slug: slugify(name) },
        update: { name, sortOrder: index },
        create: {
          name,
          slug: slugify(name),
          description: `${name} sections for modern Shopify storefronts.`,
          sortOrder: index
        }
      })
    )
  );

  const hero = categories.find((category) => category.slug === "hero") ?? categories[0]!;
  const trust = categories.find((category) => category.slug === "trust-badges") ?? categories[0]!;

  const spotlight = await prisma.section.upsert({
    where: { slug: "atelier-split-hero" },
    update: {},
    create: {
      name: "Atelier Split Hero",
      slug: "atelier-split-hero",
      shortDescription: "A refined launch hero with editorial media, dual CTAs, and mobile-first art direction.",
      description:
        "A premium hero section built for product launches, campaign pages, and brand-led collections. Includes settings for media alignment, CTA priority, badges, color tone, and responsive focal points.",
      categoryId: hero.id,
      status: "PUBLISHED",
      priceMinor: 2900,
      compareAtPriceMinor: 3900,
      currency: siteConfig.commerce.currency,
      isFree: false,
      isFeatured: true,
      compatibility: ["Online Store 2.0", "Dawn 14+", "OS 2.0 JSON templates"],
      features: ["Dual call-to-action controls", "Mobile focal point settings", "Image and video support", "Theme editor schema"],
      supportedTemplates: ["index", "page", "collection"],
      testedVersions: ["Dawn 14.0", "Refresh 15.0"],
      responsiveNotes: "The media stack swaps from split desktop layout to a focused top image on small screens.",
      installationSummary: "Upload the section file, add the assets, then add Atelier Split Hero from the theme editor.",
      licenseType: "Single-store commercial license",
      supportDetails: "Includes installation guidance and bug-fix support for the purchased version.",
      publishedAt: new Date(),
      versions: {
        create: {
          version: "1.0.0",
          changelog: "Initial release.",
          privateSourceObjectKey: "source/atelier-split-hero/1.0.0/source.zip",
          sourceChecksum: "demo-checksum-atelier",
          validationStatus: "PASSED",
          previewBuildStatus: "APPROVED",
          previewObjectKey: "previews/atelier-split-hero/1.0.0/index.html",
          thumbnailObjectKey: "media/atelier-split-hero/thumb.webp",
          includedFiles: ["sections/atelier-split-hero.liquid", "assets/atelier-split-hero.css", "README.md", "LICENSE.txt"],
          publishedAt: new Date(),
          manifest: {
            packageName: "Atelier Split Hero",
            slug: "atelier-split-hero",
            version: "1.0.0",
            entry: "sections/atelier-split-hero.liquid",
            licenseType: "single-store"
          }
        }
      }
    }
  });

  await prisma.section.upsert({
    where: { slug: "assurance-ribbon" },
    update: {},
    create: {
      name: "Assurance Ribbon",
      slug: "assurance-ribbon",
      shortDescription: "A free trust badge strip for shipping, returns, secure checkout, and support promises.",
      description:
        "A compact trust-building section for product and cart pages. Each badge supports an icon, heading, text, and link.",
      categoryId: trust.id,
      status: "PUBLISHED",
      priceMinor: 0,
      currency: siteConfig.commerce.currency,
      isFree: true,
      isFeatured: true,
      compatibility: ["Online Store 2.0", "Dawn 13+"],
      features: ["Four editable badges", "Responsive wrapping", "Accessible icon labels"],
      supportedTemplates: ["product", "cart", "index"],
      testedVersions: ["Dawn 13.0", "Dawn 14.0"],
      responsiveNotes: "Badges wrap into two columns on tablets and one column on narrow screens.",
      installationSummary: "Copy the section into your theme and add it from the theme editor.",
      licenseType: "Free single-store license",
      supportDetails: "Community support only for the free version.",
      publishedAt: new Date(),
      versions: {
        create: {
          version: "1.0.0",
          changelog: "Initial free release.",
          privateSourceObjectKey: "source/assurance-ribbon/1.0.0/source.zip",
          sourceChecksum: "demo-checksum-assurance",
          validationStatus: "PASSED",
          previewBuildStatus: "APPROVED",
          previewObjectKey: "previews/assurance-ribbon/1.0.0/index.html",
          thumbnailObjectKey: "media/assurance-ribbon/thumb.webp",
          includedFiles: ["sections/assurance-ribbon.liquid", "README.md", "LICENSE.txt"],
          publishedAt: new Date(),
          manifest: {
            packageName: "Assurance Ribbon",
            slug: "assurance-ribbon",
            version: "1.0.0",
            entry: "sections/assurance-ribbon.liquid",
            licenseType: "free"
          }
        }
      }
    }
  });

  await prisma.media.createMany({
    data: [
      {
        sectionId: spotlight.id,
        type: "THUMBNAIL",
        objectKey: "media/atelier-split-hero/thumb.webp",
        publicUrl: "/demo/atelier-hero.svg",
        altText: "Preview of Atelier Split Hero section",
        width: 1200,
        height: 800
      }
    ],
    skipDuplicates: true
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
