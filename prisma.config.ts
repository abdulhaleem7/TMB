import "dotenv/config";
import { defineConfig } from "prisma/config";

// Used only to author migrations, on a throwaway local file. `npm run db:migrate` applies them
// to any database, including Turso, which the Prisma CLI cannot reach.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.PRISMA_CLI_DATABASE_URL ?? "file:./prisma/scratch.db" },
});
