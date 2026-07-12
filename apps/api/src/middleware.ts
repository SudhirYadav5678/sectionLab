import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import rateLimit from "express-rate-limit";
import { prisma } from "@sectionlab/database";
import type { Prisma } from "@sectionlab/database";
import { HttpError } from "./errors.js";

export const requestId = (req: Request, res: Response, next: NextFunction) => {
  const id = req.header("x-request-id") ?? crypto.randomUUID();
  res.locals.requestId = id;
  res.setHeader("x-request-id", id);
  next();
};

export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false
});

export const writeRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: true,
  legacyHeaders: false
});

export function requireCsrf(req: Request, _res: Response, next: NextFunction) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.path === "/api/webhooks/stripe") return next();
  const header = req.header("x-csrf-token");
  if (!req.session.csrfToken || header !== req.session.csrfToken) {
    throw new HttpError(403, "FORBIDDEN", "Invalid or missing CSRF token.");
  }
  next();
}

export function ensureCsrfToken(req: Request) {
  req.session.csrfToken ??= crypto.randomBytes(32).toString("hex");
  return req.session.csrfToken;
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.userId) {
    throw new HttpError(401, "UNAUTHENTICATED", "Sign in required.");
  }
  next();
}

export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.session.userId) {
    throw new HttpError(401, "UNAUTHENTICATED", "Sign in required.");
  }
  const user = await prisma.user.findUnique({
    where: { id: req.session.userId },
    select: { role: true, mfaEnabled: true }
  });
  if (!user || user.role !== "ADMIN") {
    throw new HttpError(403, "FORBIDDEN", "Administrator access required.");
  }
  if (!user.mfaEnabled) {
    throw new HttpError(403, "FORBIDDEN", "Administrator MFA is required.");
  }
  next();
}

export async function audit(req: Request, action: string, entityType: string, entityId?: string, metadata: Record<string, unknown> = {}) {
  await prisma.auditLog.create({
    data: {
      adminUserId: req.session.userId,
      action,
      entityType,
      entityId,
      metadata: metadata as Prisma.InputJsonValue,
      ipAddress: req.ip,
      userAgent: req.get("user-agent")
    }
  });
}
