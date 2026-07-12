import argon2 from "argon2";
import { prisma } from "../src/index.js";

async function main() {
  const email = process.env.INITIAL_ADMIN_EMAIL;
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!email || !password || password.length < 16) {
    throw new Error("Set INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD with a password of at least 16 characters.");
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1
  });

  await prisma.user.upsert({
    where: { email: email.toLowerCase() },
    update: {
      role: "ADMIN",
      passwordHash,
      emailVerifiedAt: new Date(),
      mfaEnabled: true
    },
    create: {
      email: email.toLowerCase(),
      passwordHash,
      role: "ADMIN",
      emailVerifiedAt: new Date(),
      mfaEnabled: true
    }
  });

  await prisma.auditLog.create({
    data: {
      action: "ADMIN_BOOTSTRAPPED",
      entityType: "User",
      metadata: { email: email.toLowerCase() }
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
    console.log("Admin account created or updated.");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
