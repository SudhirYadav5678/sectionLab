import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "req.body.token",
      "res.headers.set-cookie",
      "*.secret",
      "*.privateSourceObjectKey"
    ],
    remove: true
  }
});
