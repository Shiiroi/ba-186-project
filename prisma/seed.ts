import { PrismaClient } from "@prisma/client";
import { runSeed } from "./seed-core";

const prisma = new PrismaClient();

runSeed(prisma, { reset: true })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
