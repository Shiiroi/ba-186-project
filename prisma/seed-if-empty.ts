import { PrismaClient } from "@prisma/client";
import { runSeed } from "./seed-core";

const prisma = new PrismaClient();

runSeed(prisma, { reset: false })
  .catch((err) => {
    console.error("Auto-seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
