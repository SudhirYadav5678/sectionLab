import "express-session";
import type { Role } from "@sectionlab/database";

declare module "express-session" {
  interface SessionData {
    userId?: string;
    role?: Role;
    csrfToken?: string;
    mfaSatisfied?: boolean;
  }
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHENTICATED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR";
