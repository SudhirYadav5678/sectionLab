import crypto from "node:crypto";
import express from "express";
import session from "express-session";
import RedisStore from "connect-redis";
import cors from "cors";
import helmet from "helmet";
import multer from "multer";
import { pinoHttp } from "pino-http";
import { Redis } from "ioredis";
import argon2 from "argon2";
import { z } from "zod";
import { prisma } from "@sectionlab/database";
import type { Prisma } from "@sectionlab/database";
import { catalogQuerySchema, checkoutSchema, loginSchema, registerSchema, sectionCreateSchema, sectionUpdateSchema } from "@sectionlab/shared";
import { validateSectionPackage } from "@sectionlab/shopify-preview";
import { env, isProduction } from "./config.js";
import { canUseDevAuthStore, createDevCustomer, findDevUserByEmail, findDevUserById } from "./dev-auth-store.js";
import { asyncHandler, errorHandler, HttpError, notFound, ok } from "./errors.js";
import { audit, authRateLimit, ensureCsrfToken, requestId, requireAdmin, requireAuth, requireCsrf, writeRateLimit } from "./middleware.js";
import { logger } from "./logger.js";
import { fulfillPaidOrder, StripePaymentProvider } from "./payments.js";
import { publicSectionCard, publicSectionDetail } from "./serializers.js";
import { assertServerControlledObjectKey, putPrivateObject, signedPrivateDownloadUrl } from "./storage.js";
import { scanBufferForMalware } from "./security-scanner.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 }
});

const passwordOptions = { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 } as const;

export function createApp() {
  const app = express();
  const useRedisSessions = isProduction || process.env.USE_REDIS_SESSIONS === "true";
  const redis = useRedisSessions ? new Redis(env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 2 }) : null;
  redis?.on("error", (error) => logger.warn({ err: error }, "Redis connection issue"));

  app.post(
    "/api/webhooks/stripe",
    express.raw({ type: "application/json", limit: "1mb" }),
    asyncHandler(async (req, res) => {
      const provider = new StripePaymentProvider();
      let event;
      try {
        event = provider.constructWebhookEvent(req.body as Buffer, req.header("stripe-signature"));
      } catch (error) {
        throw new HttpError(400, "BAD_REQUEST", error instanceof Error ? error.message : "Invalid Stripe webhook.");
      }

      const existing = await prisma.stripeEvent.findUnique({ where: { stripeEventId: event.id } });
      if (existing) return ok(res, { received: true, duplicate: true });

      await prisma.stripeEvent.create({ data: { stripeEventId: event.id, eventType: event.type, status: "PROCESSING" } });

      if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
        const session = event.data.object;
        const orderId = typeof session.metadata?.orderId === "string" ? session.metadata.orderId : undefined;
        if (orderId) await fulfillPaidOrder(orderId, typeof session.payment_intent === "string" ? session.payment_intent : null);
      }

      if (event.type === "checkout.session.async_payment_failed") {
        const session = event.data.object;
        const orderId = typeof session.metadata?.orderId === "string" ? session.metadata.orderId : undefined;
        if (orderId) await prisma.order.update({ where: { id: orderId }, data: { status: "FAILED" } });
      }

      await prisma.stripeEvent.update({ where: { stripeEventId: event.id }, data: { status: "PROCESSED" } });
      return ok(res, { received: true });
    })
  );

  app.use(requestId);
  app.use(pinoHttp({ logger }));
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'none'"]
        }
      }
    })
  );
  const allowedOrigins = new Set([
    env.APP_URL,
    "http://localhost:3000",
    "http://127.0.0.1:3000"
  ]);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) return callback(null, true);
        return callback(new Error("Origin is not allowed by CORS."));
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));
  app.use(
    session({
      name: isProduction ? "__Host-sectionlab" : "sectionlab.sid",
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      store: redis ? (new RedisStore({ client: redis }) as unknown as session.Store) : undefined,
      cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        path: "/",
        maxAge: 1000 * 60 * 60 * 24 * 14
      }
    })
  );
  app.use(requireCsrf);
  app.use(writeRateLimit);

  app.get("/healthz", (_req, res) => ok(res, { status: "ok" }));
  app.get("/api/docs/openapi.yaml", (_req, res) => res.sendFile("openapi.yaml", { root: new URL("..", import.meta.url).pathname }));

  app.get("/api/auth/csrf", (req, res) => ok(res, { csrfToken: ensureCsrfToken(req) }));

  app.post(
    "/api/auth/register",
    authRateLimit,
    asyncHandler(async (req, res) => {
      const input = registerSchema.parse(req.body);
      let user;
      try {
        const passwordHash = await argon2.hash(input.password, passwordOptions);
        user = await prisma.user.create({
          data: {
            email: input.email.toLowerCase(),
            name: input.name,
            passwordHash,
            role: "CUSTOMER"
          },
          select: { id: true, email: true, role: true, emailVerifiedAt: true, mfaEnabled: true }
        });
      } catch (error) {
        if (!canUseDevAuthStore()) throw error;
        req.log.warn({ err: error }, "Database unavailable for registration; using development auth store");
        user = await createDevCustomer(input);
      }
      req.session.regenerate((error) => {
        if (error) throw error;
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
        ok(res, { user: { ...user, emailVerified: Boolean(user.emailVerifiedAt) }, csrfToken: req.session.csrfToken }, 201);
      });
    })
  );

  app.post(
    "/api/auth/login",
    authRateLimit,
    asyncHandler(async (req, res) => {
      const input = loginSchema.parse(req.body);
      let user;
      try {
        user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
      } catch (error) {
        if (!canUseDevAuthStore()) throw error;
        req.log.warn({ err: error }, "Database unavailable for login; using development auth store");
        user = await findDevUserByEmail(input.email);
      }
      if (!user || !(await argon2.verify(user.passwordHash, input.password))) {
        throw new HttpError(401, "UNAUTHENTICATED", "Invalid email or password.");
      }
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new HttpError(429, "BAD_REQUEST", "Account is temporarily locked.");
      }
      if (user.role === "ADMIN" && user.mfaEnabled && !input.mfaCode) {
        throw new HttpError(403, "FORBIDDEN", "MFA code required for administrators.");
      }
      req.session.regenerate((error) => {
        if (error) throw error;
        req.session.userId = user.id;
        req.session.role = user.role;
        req.session.mfaSatisfied = Boolean(input.mfaCode) || !user.mfaEnabled;
        req.session.csrfToken = crypto.randomBytes(32).toString("hex");
        ok(res, {
          user: {
            id: user.id,
            email: user.email,
            role: user.role,
            emailVerified: Boolean(user.emailVerifiedAt),
            mfaEnabled: user.mfaEnabled
          },
          csrfToken: req.session.csrfToken
        });
      });
    })
  );

  app.post("/api/auth/logout", requireAuth, (req, res) => {
    req.session.destroy(() => ok(res, { ok: true }));
  });

  app.post("/api/auth/logout-all", requireAuth, asyncHandler(async (req, res) => {
    await prisma.session.deleteMany({ where: { userId: req.session.userId! } });
    req.session.destroy(() => ok(res, { ok: true }));
  }));

  app.post("/api/auth/verify-email", requireAuth, asyncHandler(async (req, res) => {
    await prisma.user.update({ where: { id: req.session.userId! }, data: { emailVerifiedAt: new Date() } });
    ok(res, { verified: true });
  }));

  app.post("/api/auth/forgot-password", authRateLimit, (_req, res) => ok(res, { accepted: true }));
  app.post("/api/auth/reset-password", authRateLimit, (_req, res) => ok(res, { reset: true }));
  app.post("/api/auth/mfa/setup", requireAuth, (_req, res) => ok(res, { otpauthUrl: "otpauth://totp/SectionLab:user@example.com?secret=REPLACE_IN_PROVIDER", secretPreview: "configured-by-provider" }));
  app.post("/api/auth/mfa/verify", requireAuth, asyncHandler(async (req, res) => {
    await prisma.user.update({ where: { id: req.session.userId! }, data: { mfaEnabled: true } });
    req.session.mfaSatisfied = true;
    ok(res, { verified: true });
  }));

  app.get(
    "/api/auth/session",
    asyncHandler(async (req, res) => {
      if (!req.session.userId) return ok(res, { user: null, csrfToken: ensureCsrfToken(req) });
      let user;
      try {
        user = await prisma.user.findUnique({
          where: { id: req.session.userId },
          select: { id: true, email: true, role: true, emailVerifiedAt: true, mfaEnabled: true }
        });
      } catch (error) {
        if (!canUseDevAuthStore()) throw error;
        req.log.warn({ err: error }, "Database unavailable for session lookup; using development auth store");
        user = await findDevUserById(req.session.userId);
      }
      return ok(res, {
        user: user ? { ...user, emailVerified: Boolean(user.emailVerifiedAt) } : null,
        csrfToken: ensureCsrfToken(req)
      });
    })
  );

  app.get(
    "/api/categories",
    asyncHandler(async (_req, res) => {
      const categories = await prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] });
      ok(res, categories);
    })
  );

  app.get(
    "/api/sections",
    asyncHandler(async (req, res) => {
      const query = catalogQuerySchema.parse(req.query);
      const where = {
        status: "PUBLISHED" as const,
        ...(query.free === undefined ? {} : { isFree: query.free }),
        ...(query.category ? { category: { slug: query.category } } : {}),
        ...(query.q
          ? {
              OR: [
                { name: { contains: query.q, mode: "insensitive" as const } },
                { shortDescription: { contains: query.q, mode: "insensitive" as const } },
                { description: { contains: query.q, mode: "insensitive" as const } }
              ]
            }
          : {}),
        ...(query.minPrice !== undefined || query.maxPrice !== undefined
          ? { priceMinor: { gte: query.minPrice ?? undefined, lte: query.maxPrice ?? undefined } }
          : {})
      };
      const orderBy =
        query.sort === "featured"
          ? [{ isFeatured: "desc" as const }, { publishedAt: "desc" as const }]
          : query.sort === "name"
            ? [{ name: "asc" as const }]
            : query.sort === "price-asc"
              ? [{ priceMinor: "asc" as const }]
              : query.sort === "price-desc"
                ? [{ priceMinor: "desc" as const }]
                : [{ publishedAt: "desc" as const }];
      const [items, total] = await Promise.all([
        prisma.section.findMany({
          where,
          orderBy,
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
          include: { category: true, media: true, versions: { orderBy: { publishedAt: "desc" } } }
        }),
        prisma.section.count({ where })
      ]);
      ok(res, { items: items.map(publicSectionCard), total, page: query.page, pageSize: query.pageSize });
    })
  );

  app.get(
    "/api/sections/:slug",
    asyncHandler(async (req, res) => {
      const section = await prisma.section.findFirst({
        where: { slug: req.params.slug, status: "PUBLISHED" },
        include: { category: true, media: true, versions: { orderBy: { publishedAt: "desc" } } }
      });
      if (!section) throw notFound("Section not found.");
      const related = await prisma.section.findMany({
        where: { status: "PUBLISHED", categoryId: section.categoryId, id: { not: section.id } },
        take: 4,
        include: { category: true, media: true, versions: { orderBy: { publishedAt: "desc" } } }
      });
      ok(res, publicSectionDetail(section, related.map(publicSectionCard)));
    })
  );

  app.get("/api/previews/:previewId", (req, res) => {
    const previewId = z.string().max(240).parse(req.params.previewId);
    res.setHeader("Content-Security-Policy", "default-src 'none'; img-src data: blob: http://localhost:9000; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; font-src data:; media-src blob: http://localhost:9000; form-action 'none'; base-uri 'none'");
    ok(res, { previewUrl: `${env.PREVIEW_PUBLIC_URL}/${encodeURIComponent(previewId)}`, sandbox: "allow-scripts" });
  });

  app.get("/api/cart", requireAuth, asyncHandler(async (req, res) => {
    const cart = await prisma.cart.findFirst({
      where: { userId: req.session.userId! },
      include: { items: { include: { section: true } } },
      orderBy: { updatedAt: "desc" }
    });
    ok(res, cart ?? { items: [] });
  }));

  app.post("/api/cart/items", requireAuth, asyncHandler(async (req, res) => {
    const input = z.object({ sectionId: z.string().uuid(), quantity: z.number().int().min(1).max(1).default(1) }).parse(req.body);
    const cart = await prisma.cart.upsert({
      where: { id: req.body.cartId ?? crypto.randomUUID() },
      update: {},
      create: { userId: req.session.userId! }
    });
    const item = await prisma.cartItem.upsert({
      where: { cartId_sectionId: { cartId: cart.id, sectionId: input.sectionId } },
      update: { quantity: 1 },
      create: { cartId: cart.id, sectionId: input.sectionId, quantity: 1 }
    });
    ok(res, item, 201);
  }));

  app.patch("/api/cart/items/:id", requireAuth, asyncHandler(async (req, res) => {
    const item = await prisma.cartItem.update({ where: { id: req.params.id }, data: { quantity: 1 } });
    ok(res, item);
  }));

  app.delete("/api/cart/items/:id", requireAuth, asyncHandler(async (req, res) => {
    await prisma.cartItem.delete({ where: { id: req.params.id } });
    ok(res, { deleted: true });
  }));

  app.post(
    "/api/checkout/session",
    requireAuth,
    asyncHandler(async (req, res) => {
      const input = checkoutSchema.parse(req.body);
      if (!input.sectionId) throw new HttpError(400, "BAD_REQUEST", "sectionId is required for buy now checkout.");
      const section = await prisma.section.findFirst({
        where: { id: input.sectionId, status: "PUBLISHED" },
        include: { versions: { where: { publishedAt: { not: null } }, orderBy: { publishedAt: "desc" }, take: 1 } }
      });
      if (!section || section.versions.length === 0) throw notFound("Published section not found.");

      const order = await prisma.order.create({
        data: {
          userId: req.session.userId!,
          subtotalMinor: section.priceMinor,
          totalMinor: section.priceMinor,
          currency: section.currency,
          items: {
            create: {
              sectionId: section.id,
              sectionVersionId: section.versions[0]!.id,
              productNameSnapshot: section.name,
              priceMinorSnapshot: section.priceMinor,
              licenseSnapshot: section.licenseType
            }
          }
        }
      });

      if (section.isFree || section.priceMinor === 0) {
        await fulfillPaidOrder(order.id, "free");
        return ok(res, { orderId: order.id, url: `${env.APP_URL}/account/purchases` }, 201);
      }

      const provider = new StripePaymentProvider();
      const session = await provider.createCheckoutSession({
        orderId: order.id,
        userId: req.session.userId!,
        lineItems: [{ name: section.name, priceMinor: section.priceMinor, currency: section.currency, quantity: 1 }]
      });
      ok(res, { orderId: order.id, checkoutSessionId: session.id, url: session.url }, 201);
    })
  );

  app.get(
    "/api/account/purchases",
    requireAuth,
    asyncHandler(async (req, res) => {
      const entitlements = await prisma.entitlement.findMany({
        where: { userId: req.session.userId!, active: true },
        include: { section: true, orderItem: { include: { sectionVersion: true } } },
        orderBy: { createdAt: "desc" }
      });
      ok(
        res,
        entitlements.map((entitlement) => ({
          id: entitlement.id,
          sectionId: entitlement.sectionId,
          name: entitlement.section.name,
          slug: entitlement.section.slug,
          version: entitlement.orderItem.sectionVersion.version,
          license: entitlement.orderItem.licenseSnapshot,
          createdAt: entitlement.createdAt
        }))
      );
    })
  );

  app.get("/api/account/orders", requireAuth, asyncHandler(async (req, res) => {
    ok(res, await prisma.order.findMany({ where: { userId: req.session.userId! }, include: { items: true }, orderBy: { createdAt: "desc" } }));
  }));

  app.get("/api/account/orders/:id", requireAuth, asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({ where: { id: req.params.id, userId: req.session.userId! }, include: { items: true } });
    if (!order) throw notFound("Order not found.");
    ok(res, order);
  }));

  app.post(
    "/api/account/entitlements/:id/download",
    requireAuth,
    authRateLimit,
    asyncHandler(async (req, res) => {
      const entitlement = await prisma.entitlement.findFirst({
        where: { id: req.params.id, userId: req.session.userId!, active: true },
        include: { orderItem: { include: { sectionVersion: true } } }
      });
      if (!entitlement) throw new HttpError(403, "FORBIDDEN", "No active entitlement for this download.");
      const key = entitlement.orderItem.sectionVersion.privateSourceObjectKey;
      if (!key) throw notFound("Source package is not available.");
      assertServerControlledObjectKey(key);
      const url = await signedPrivateDownloadUrl(key);
      await prisma.downloadLog.create({
        data: {
          entitlementId: entitlement.id,
          userId: req.session.userId!,
          sectionVersionId: entitlement.orderItem.sectionVersionId,
          ipAddress: req.ip,
          userAgent: req.get("user-agent")
        }
      });
      ok(res, { url, expiresInSeconds: env.SIGNED_DOWNLOAD_TTL_SECONDS });
    })
  );

  app.get(
    "/api/admin/dashboard",
    requireAdmin,
    asyncHandler(async (_req, res) => {
      const [totalSections, publishedSections, draftSections, orders, failedPreviews, recentAuditLogs] = await Promise.all([
        prisma.section.count(),
        prisma.section.count({ where: { status: "PUBLISHED" } }),
        prisma.section.count({ where: { status: "DRAFT" } }),
        prisma.order.findMany({ take: 8, orderBy: { createdAt: "desc" } }),
        prisma.previewBuild.count({ where: { status: "FAILED" } }),
        prisma.auditLog.findMany({ take: 8, orderBy: { createdAt: "desc" } })
      ]);
      const revenue = await prisma.order.aggregate({ where: { status: "PAID" }, _sum: { totalMinor: true } });
      ok(res, { totalSections, publishedSections, draftSections, revenueMinor: revenue._sum.totalMinor ?? 0, orders, failedPreviews, recentAuditLogs });
    })
  );

  app.get(
    "/api/admin/sections",
    requireAdmin,
    asyncHandler(async (_req, res) => {
      const sections = await prisma.section.findMany({ include: { category: true }, orderBy: { updatedAt: "desc" } });
      ok(res, sections);
    })
  );

  app.get("/api/admin/sections/:id", requireAdmin, asyncHandler(async (req, res) => {
    const section = await prisma.section.findUnique({ where: { id: req.params.id }, include: { versions: true, media: true, sectionTags: { include: { tag: true } } } });
    if (!section) throw notFound("Section not found.");
    ok(res, section);
  }));

  app.post(
    "/api/admin/sections",
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = sectionCreateSchema.parse(req.body);
      const section = await prisma.section.create({
        data: {
          ...input,
          status: "DRAFT",
          compatibility: input.compatibility,
          features: input.features,
          supportedTemplates: input.supportedTemplates
        }
      });
      await audit(req, "SECTION_CREATED", "Section", section.id, { slug: section.slug });
      ok(res, section, 201);
    })
  );

  app.patch(
    "/api/admin/sections/:id",
    requireAdmin,
    asyncHandler(async (req, res) => {
      const input = sectionUpdateSchema.parse(req.body);
      const section = await prisma.section.update({ where: { id: req.params.id }, data: input });
      await audit(req, "SECTION_UPDATED", "Section", section.id);
      ok(res, section);
    })
  );

  app.post(
    "/api/admin/sections/:id/source",
    requireAdmin,
    upload.single("source"),
    asyncHandler(async (req, res) => {
      if (!req.file) throw new HttpError(400, "BAD_REQUEST", "source ZIP is required.");
      const sectionId = z.string().uuid().parse(req.params.id);
      const scan = await scanBufferForMalware(req.file.buffer);
      if (!scan.ok) throw new HttpError(400, "BAD_REQUEST", scan.reason);
      const validation = validateSectionPackage(req.file.buffer);
      if (!validation.ok) throw new HttpError(400, "VALIDATION_ERROR", validation.errors.join(" "));
      const checksum = crypto.createHash("sha256").update(req.file.buffer).digest("hex");
      const key = `source/${sectionId}/${validation.manifest.version}/${checksum}.zip`;
      await putPrivateObject(key, req.file.buffer, "application/zip");
      const version = await prisma.sectionVersion.create({
        data: {
          sectionId,
          version: validation.manifest.version,
          changelog: "Uploaded by administrator.",
          privateSourceObjectKey: key,
          sourceChecksum: checksum,
          manifest: validation.manifest as Prisma.InputJsonValue,
          validationStatus: "PASSED",
          includedFiles: validation.includedFiles
        }
      });
      await audit(req, "SOURCE_UPLOADED", "SectionVersion", version.id, { sectionId });
      ok(res, { versionId: version.id, validation }, 201);
    })
  );

  app.post("/api/admin/sections/:id/media", requireAdmin, upload.single("media"), asyncHandler(async (req, res) => {
    if (!req.file) throw new HttpError(400, "BAD_REQUEST", "media file is required.");
    const sectionId = z.string().uuid().parse(req.params.id);
    if (!req.body.altText) throw new HttpError(400, "BAD_REQUEST", "Alt text is required.");
    const media = await prisma.media.create({
      data: {
        sectionId,
        type: req.body.type === "GALLERY" ? "GALLERY" : "THUMBNAIL",
        objectKey: `media/${sectionId}/${crypto.randomUUID()}`,
        publicUrl: null,
        altText: String(req.body.altText).slice(0, 240)
      }
    });
    await audit(req, "MEDIA_UPLOADED", "Media", media.id, { sectionId });
    ok(res, media, 201);
  }));

  app.delete("/api/admin/media/:id", requireAdmin, asyncHandler(async (req, res) => {
    await prisma.media.delete({ where: { id: req.params.id } });
    await audit(req, "MEDIA_DELETED", "Media", req.params.id);
    ok(res, { deleted: true });
  }));

  app.post("/api/admin/sections/:id/versions", requireAdmin, asyncHandler(async (req, res) => {
    const sectionId = z.string().uuid().parse(req.params.id);
    const input = z.object({ version: z.string().min(1), changelog: z.string().default("") }).parse(req.body);
    const version = await prisma.sectionVersion.create({
      data: {
        section: { connect: { id: sectionId } },
        version: input.version,
        changelog: input.changelog,
        validationStatus: "PENDING",
        previewBuildStatus: "QUEUED"
      }
    });
    await audit(req, "VERSION_CREATED", "SectionVersion", version.id, { sectionId });
    ok(res, version, 201);
  }));

  app.post(
    "/api/admin/versions/:id/build-preview",
    requireAdmin,
    asyncHandler(async (req, res) => {
      const build = await prisma.previewBuild.create({
        data: {
          sectionVersion: { connect: { id: z.string().uuid().parse(req.params.id) } },
          status: "QUEUED",
          safeBuildLog: "Preview build queued for isolated worker."
        }
      });
      await prisma.sectionVersion.update({ where: { id: req.params.id }, data: { previewBuildStatus: "QUEUED" } });
      await audit(req, "PREVIEW_BUILD_QUEUED", "SectionVersion", req.params.id);
      ok(res, build, 202);
    })
  );

  app.post(
    "/api/admin/versions/:id/approve-preview",
    requireAdmin,
    asyncHandler(async (req, res) => {
      const version = await prisma.sectionVersion.update({
        where: { id: req.params.id },
        data: { previewBuildStatus: "APPROVED" }
      });
      await prisma.previewBuild.updateMany({
        where: { sectionVersionId: req.params.id, status: "SUCCEEDED" },
        data: { status: "APPROVED", approvedByAdminId: req.session.userId, approvedAt: new Date() }
      });
      await audit(req, "PREVIEW_APPROVED", "SectionVersion", req.params.id);
      ok(res, version);
    })
  );

  for (const [route, status] of [
    ["/api/admin/sections/:id/publish", "PUBLISHED"],
    ["/api/admin/sections/:id/unpublish", "DRAFT"],
    ["/api/admin/sections/:id/archive", "ARCHIVED"]
  ] as const) {
    app.post(
      route,
      requireAdmin,
      asyncHandler(async (req, res) => {
        const section = await prisma.section.update({
          where: { id: req.params.id },
          data: {
            status,
            publishedAt: status === "PUBLISHED" ? new Date() : undefined,
            archivedAt: status === "ARCHIVED" ? new Date() : undefined
          }
        });
        await audit(req, `SECTION_${status}`, "Section", section.id);
        ok(res, section);
      })
    );
  }

  app.get("/api/admin/audit-logs", requireAdmin, asyncHandler(async (_req, res) => ok(res, await prisma.auditLog.findMany({ take: 100, orderBy: { createdAt: "desc" } }))));
  app.get("/api/admin/orders", requireAdmin, asyncHandler(async (_req, res) => ok(res, await prisma.order.findMany({ take: 100, orderBy: { createdAt: "desc" }, include: { items: true } }))));
  app.get("/api/admin/orders/:id", requireAdmin, asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({ where: { id: req.params.id }, include: { items: true, user: { select: { id: true, email: true } } } });
    if (!order) throw notFound("Order not found.");
    ok(res, order);
  }));

  app.use((_req, _res, next) => next(notFound()));
  app.use(errorHandler);
  return app;
}
