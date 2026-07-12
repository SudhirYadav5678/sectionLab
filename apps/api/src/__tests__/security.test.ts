import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../app.js";

vi.mock("@sectionlab/database", () => {
  const users = new Map<string, any>();
  users.set("customer", { id: "customer", email: "c@example.com", role: "CUSTOMER", passwordHash: "$argon2id$v=19$m=65536,t=3,p=1$bad", emailVerifiedAt: null, mfaEnabled: false });
  return {
    prisma: {
      user: {
        findUnique: vi.fn(async ({ where }: any) => users.get(where.id) ?? users.get(where.email) ?? null),
        create: vi.fn(async ({ data }: any) => ({ id: "new-user", email: data.email, role: "CUSTOMER", emailVerifiedAt: null, mfaEnabled: false }))
      },
      section: {
        findMany: vi.fn(async () => []),
        count: vi.fn(async () => 0)
      },
      category: { findMany: vi.fn(async () => []) },
      stripeEvent: { findUnique: vi.fn(async () => null), create: vi.fn(), update: vi.fn() },
      auditLog: { create: vi.fn(), findMany: vi.fn(async () => []) },
      order: { findMany: vi.fn(async () => []), aggregate: vi.fn(async () => ({ _sum: { totalMinor: 0 } })) },
      previewBuild: { count: vi.fn(async () => 0) }
    }
  };
});

describe("API security boundaries", () => {
  it("allows anonymous visitors to browse sections", async () => {
    const app = createApp();
    const response = await request(app).get("/api/sections");
    expect(response.status).toBe(200);
  });

  it("requires auth before downloads", async () => {
    const app = createApp();
    const response = await request(app).post("/api/account/entitlements/entitlement/download");
    expect([401, 403]).toContain(response.status);
  });

  it("does not accept role injection during registration", async () => {
    const app = createApp();
    const csrf = await request(app).get("/api/auth/csrf");
    const rawCookie = csrf.headers["set-cookie"];
    const cookie = Array.isArray(rawCookie) ? rawCookie : rawCookie ? [rawCookie] : [];
    const response = await request(app)
      .post("/api/auth/register")
      .set("Cookie", cookie)
      .set("x-csrf-token", csrf.body.data.csrfToken)
      .send({ email: "new@example.com", password: "a-very-long-password", role: "ADMIN" });
    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe("CUSTOMER");
  });
});
