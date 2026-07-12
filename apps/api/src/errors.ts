import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import type { ApiErrorCode } from "./types.js";

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: ApiErrorCode,
    message: string
  ) {
    super(message);
  }
}

export const notFound = (message = "Resource not found") => new HttpError(404, "NOT_FOUND", message);

export function asyncHandler<T extends (req: Request, res: Response, next: NextFunction) => Promise<unknown>>(handler: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next);
  };
}

export function errorHandler(error: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = res.locals.requestId as string;

  if (error instanceof ZodError) {
    return res.status(400).json({
      requestId,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed.",
        issues: error.issues.map((issue) => ({ path: issue.path, message: issue.message }))
      }
    });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({
      requestId,
      error: { code: error.code, message: error.message }
    });
  }

  req.log.error({ err: error }, "Unhandled API error");
  return res.status(500).json({
    requestId,
    error: {
      code: "INTERNAL_ERROR",
      message: process.env.NODE_ENV === "production" ? "Internal server error." : error instanceof Error ? error.message : "Unknown error."
    }
  });
}

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ requestId: res.locals.requestId, data });
}
