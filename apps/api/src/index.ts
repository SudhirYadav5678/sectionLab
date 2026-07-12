import { createApp } from "./app.js";
import { env } from "./config.js";
import { logger } from "./logger.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, "SectionLab API listening");
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.on(signal, () => {
    logger.info({ signal }, "Shutting down API");
    server.close(() => process.exit(0));
  });
}
