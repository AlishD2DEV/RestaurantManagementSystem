import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// PostgreSQL connection string, e.g.
// postgresql://postgres:password@localhost:5432/pos (see .env)
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error(
    "DATABASE_URL is not set. Add a PostgreSQL connection string to .env",
  );
}

const adapter = new PrismaPg({ connectionString });
const prismaMain = new PrismaClient({ adapter });

export { prismaMain };
