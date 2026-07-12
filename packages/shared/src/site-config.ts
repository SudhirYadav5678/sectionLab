export const siteConfig = {
  brand: {
    name: "SectionLab",
    logoMark: "SL",
    tagline: "Shopify sections that make your storefront stand out",
    legalName: "SectionLab Marketplace",
    trademarkDisclaimer:
      "SectionLab is an independent marketplace and is not affiliated with, endorsed by, or sponsored by Shopify Inc."
  },
  commerce: {
    currency: "USD",
    signedDownloadTtlSeconds: 300
  },
  colors: {
    background: "#f8f7f3",
    surface: "#ffffff",
    ink: "#161616",
    muted: "#6b6f76",
    line: "#dedbd2",
    accent: "#1f7a5a",
    accentDark: "#10583f",
    highlight: "#f1d96b"
  },
  radii: {
    card: "8px",
    control: "6px"
  },
  copy: {
    heroTitle: "Shopify sections that make your storefront stand out",
    heroBody:
      "Preview polished, versioned sections before purchase. Download secure source packages only after checkout is confirmed.",
    primaryCta: "Browse sections",
    secondaryCta: "View live previews",
    finalCta: "Find the section your store is missing"
  },
  legalPages: [
    { slug: "terms", title: "Terms of service" },
    { slug: "privacy", title: "Privacy policy" },
    { slug: "refunds", title: "Refund policy" },
    { slug: "license", title: "License terms" },
    { slug: "support", title: "Support policy" },
    { slug: "cookies", title: "Cookie notice" },
    { slug: "shopify-disclaimer", title: "Shopify trademark disclaimer" }
  ]
} as const;

export const defaultCategories = [
  "Hero",
  "Announcement bar",
  "Product information",
  "Featured collection",
  "Comparison table",
  "Testimonials",
  "FAQ",
  "Slideshow",
  "Image gallery",
  "Trust badges",
  "Upsell",
  "Countdown",
  "Before and after",
  "Logo list",
  "Video",
  "Contact",
  "Footer",
  "Custom content"
] as const;
