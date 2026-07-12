import { z } from "zod";

export const roleSchema = z.enum(["CUSTOMER", "ADMIN"]);
export const sectionStatusSchema = z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]);
export const orderStatusSchema = z.enum(["PENDING", "PAID", "FAILED", "REFUNDED", "DISPUTED"]);
export const previewBuildStatusSchema = z.enum(["QUEUED", "RUNNING", "FAILED", "SUCCEEDED", "APPROVED"]);

export const apiEnvelopeSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    requestId: z.string(),
    data
  });

export const validationErrorSchema = z.object({
  requestId: z.string(),
  error: z.object({
    code: z.string(),
    message: z.string(),
    issues: z
      .array(
        z.object({
          path: z.array(z.union([z.string(), z.number()])),
          message: z.string()
        })
      )
      .optional()
  })
});

export const registerSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(12).max(128),
  name: z.string().min(1).max(120).optional()
});

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
  mfaCode: z.string().min(6).max(8).optional()
});

export const catalogQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  free: z.coerce.boolean().optional(),
  compatibility: z.string().trim().max(80).optional(),
  sort: z
    .enum(["newest", "featured", "name", "price-asc", "price-desc"])
    .default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12)
});

export const sectionCreateSchema = z.object({
  name: z.string().min(2).max(140),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  shortDescription: z.string().min(10).max(220),
  description: z.string().min(20).max(8000),
  categoryId: z.string().uuid(),
  tags: z.array(z.string().min(1).max(40)).max(16).default([]),
  priceMinor: z.number().int().min(0),
  compareAtPriceMinor: z.number().int().min(0).optional().nullable(),
  currency: z.string().length(3),
  isFree: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  compatibility: z.array(z.string().min(1).max(80)).max(20).default([]),
  features: z.array(z.string().min(1).max(160)).max(20).default([]),
  supportedTemplates: z.array(z.string().min(1).max(80)).max(20).default([]),
  licenseType: z.string().min(2).max(80),
  supportDetails: z.string().min(1).max(2000),
  installationSummary: z.string().min(1).max(2000)
});

export const sectionUpdateSchema = sectionCreateSchema.partial().omit({ slug: true }).extend({
  status: sectionStatusSchema.optional()
});

export const cartItemSchema = z.object({
  sectionId: z.string().uuid(),
  quantity: z.number().int().min(1).max(1).default(1)
});

export const checkoutSchema = z.object({
  cartId: z.string().uuid().optional(),
  sectionId: z.string().uuid().optional(),
  discountCode: z.string().trim().max(64).optional()
});

export const entitlementDownloadSchema = z.object({
  entitlementId: z.string().uuid()
});

export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SectionCreateInput = z.infer<typeof sectionCreateSchema>;
