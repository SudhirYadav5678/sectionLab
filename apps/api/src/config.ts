import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default("http://localhost:3000"),
  API_URL: z.string().url().default("http://localhost:4000"),
  PREVIEW_PUBLIC_URL: z.string().url().default("http://localhost:4100"),
  SESSION_SECRET: z.string().min(32).default("development-session-secret-change-me-32"),
  DATABASE_URL: z.string().min(1).default("postgresql://sectionlab:sectionlab@localhost:5432/sectionlab?schema=public"),
  REDIS_URL: z.string().url().default("redis://localhost:6379"),
  S3_ENDPOINT: z.string().url().default("http://localhost:9000"),
  S3_REGION: z.string().default("us-east-1"),
  S3_ACCESS_KEY_ID: z.string().default("minioadmin"),
  S3_SECRET_ACCESS_KEY: z.string().default("minioadmin"),
  S3_PRIVATE_BUCKET: z.string().default("sectionlab-private"),
  S3_PUBLIC_BUCKET: z.string().default("sectionlab-public"),
  S3_PREVIEW_BUCKET: z.string().default("sectionlab-preview"),
  S3_FORCE_PATH_STYLE: z.coerce.boolean().default(true),
  SIGNED_DOWNLOAD_TTL_SECONDS: z.coerce.number().int().min(60).max(900).default(300),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional()
});

export const env = envSchema.parse(process.env);
export const isProduction = env.NODE_ENV === "production";
