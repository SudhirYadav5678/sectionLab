import crypto from "node:crypto";
import argon2 from "argon2";
import type { Role } from "@sectionlab/database";

type DevUser = {
  id: string;
  email: string;
  name: string | null;
  passwordHash: string;
  role: Role;
  emailVerifiedAt: Date | null;
  mfaEnabled: boolean;
  lockedUntil: Date | null;
};

const usersByEmail = new Map<string, DevUser>();

const passwordOptions = { type: argon2.argon2id, memoryCost: 65536, timeCost: 3, parallelism: 1 } as const;

export function canUseDevAuthStore() {
  return process.env.NODE_ENV !== "production" && process.env.DEV_AUTH_STORE !== "false";
}

export async function createDevCustomer(input: { email: string; password: string; name?: string }) {
  const email = input.email.toLowerCase();
  if (usersByEmail.has(email)) {
    throw new Error("An account with this email already exists.");
  }

  const user: DevUser = {
    id: crypto.randomUUID(),
    email,
    name: input.name ?? null,
    passwordHash: await argon2.hash(input.password, passwordOptions),
    role: "CUSTOMER",
    emailVerifiedAt: new Date(),
    mfaEnabled: false,
    lockedUntil: null
  };

  usersByEmail.set(email, user);
  return user;
}

export async function findDevUserByEmail(email: string) {
  return usersByEmail.get(email.toLowerCase()) ?? null;
}

export async function findDevUserById(id: string) {
  return Array.from(usersByEmail.values()).find((user) => user.id === id) ?? null;
}
