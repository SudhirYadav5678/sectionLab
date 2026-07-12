# SectionLab

SectionLab is a single-vendor marketplace for selling versioned Shopify theme sections. The Express API is the authoritative backend for auth, RBAC, product management, payment fulfillment, entitlements, downloads, uploads, and preview generation requests.

## Architecture Summary

- `apps/web`: Next.js App Router storefront, catalog, product detail, account, cart, and admin UI.
- `apps/api`: Express REST API with server-managed sessions, RBAC, CSRF, Stripe webhooks, object-storage signing, audit logging, and OpenAPI docs.
- `apps/preview-worker`: isolated worker that validates section packages and renders sanitized preview artifacts outside the trusted API process.
- `packages/database`: Prisma schema, generated client boundary, seed and create-admin CLI.
- `packages/shared`: central brand/config, Zod schemas, API envelopes, shared constants.
- `packages/shopify-preview`: restricted Liquid/schema parsing and package validation utilities.

Private source ZIPs, public listing media, and preview artifacts use separate S3-compatible buckets. Public previews are designed to be served from a separate host with no marketplace cookies and a restrictive CSP. Rendered HTML/CSS can always be inspected in a browser; the security objective is to protect the original Liquid package, source organization, docs, private object keys, and download archive.

## Local Setup

1. Copy `.env.example` to `.env` and replace secrets.
2. Start infrastructure: `docker compose up postgres redis minio`.
3. Install dependencies: `npm install`.
4. Generate Prisma client: `npm run db:generate`.
5. Apply migrations in development: `npm run db:migrate`.
6. Seed original demo content: `npm run db:seed`.
7. Create the first admin: `npm run create-admin -w packages/database`.
8. Run apps locally: `npm run dev`.

Docker can also run the API and preview worker with `docker compose up api preview-worker`. The Next.js app is usually fastest outside Docker during development.

## Security Model

- Public registration always creates `CUSTOMER` users; role values in payloads are ignored.
- Admin access is checked inside every Express admin route.
- Sessions are stored server-side in Redis with secure cookie settings in production.
- State-changing requests require CSRF tokens, except Stripe webhooks which verify raw-body signatures.
- Stripe webhooks are idempotent through a unique processed event table.
- Downloads require an active entitlement check and produce a fresh short-lived signed URL.
- Published `SectionVersion` rows are immutable in application code; updates create a new version.
- Preview generation never runs uploaded Liquid or JavaScript in the API process.

## Testing

Run `npm test`. The focused API security tests cover broken access control, role injection, unpaid downloads, webhook idempotency boundaries, forged webhook rejection, and private data redaction. Expand with Testcontainers for full PostgreSQL/Redis/S3 integration in CI.

## Deployment Notes

- Put `/api` behind the same origin or a trusted reverse proxy to the Express service.
- Serve previews from a separate host such as `preview.example.com`.
- Use private buckets for source ZIPs with SSE or KMS-backed encryption.
- Set `Secure=true`, `HttpOnly`, `SameSite=Lax`, and preferably `__Host-` cookies in production.
- Restrict CORS to exact origins; never use wildcard CORS with credentials.
- Configure Stripe webhook raw-body handling before JSON parsing.
- Review legal, refund, tax, and license copy with qualified professionals before launch.
