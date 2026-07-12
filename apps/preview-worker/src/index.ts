import { setTimeout as delay } from "node:timers/promises";
import { Redis } from "ioredis";
import pino from "pino";
import { readZipTextEntry, renderRestrictedLiquid, validateSectionPackage } from "@sectionlab/shopify-preview";
import { z } from "zod";

const logger = pino({ level: process.env.LOG_LEVEL ?? "info" });
const jobSchema = z.object({
  sectionVersionId: z.string().uuid(),
  sourceObjectKey: z.string(),
  inputObjectUrl: z.string().url().optional(),
  demoData: z.record(z.unknown()).default({})
});

async function processJob(raw: string) {
  const job = jobSchema.parse(JSON.parse(raw));
  logger.info({ sectionVersionId: job.sectionVersionId }, "Preview job started");

  if (!job.inputObjectUrl) {
    throw new Error("Preview worker requires a short-lived input object URL. It does not receive application secrets or database credentials.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(job.inputObjectUrl, { signal: controller.signal });
    if (!response.ok) throw new Error("Unable to read short-lived source object.");
    const buffer = Buffer.from(await response.arrayBuffer());
    const validation = validateSectionPackage(buffer);
    if (!validation.ok) throw new Error(validation.errors.join(" "));

    const sectionSource = readZipTextEntry(buffer, validation.manifest.entry);
    const html = await renderRestrictedLiquid(sectionSource, job.demoData, 3000);
    logger.info({ sectionVersionId: job.sectionVersionId, bytes: html.length }, "Preview artifact rendered");
  } finally {
    clearTimeout(timeout);
  }
}

async function main() {
  const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
  const redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
  logger.info("Preview worker listening for preview:jobs");

  for (;;) {
    const item = await redis.blpop("preview:jobs", 5);
    if (!item) {
      await delay(250);
      continue;
    }
    const [, raw] = item;
    try {
      await processJob(raw);
    } catch (error) {
      logger.error({ err: error }, "Preview job failed");
    }
  }
}

main().catch((error) => {
  logger.fatal({ err: error }, "Preview worker crashed");
  process.exit(1);
});
