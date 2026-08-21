import { defineConfig } from "drizzle-kit";
import { env } from "./lib/env.mjs";

export default defineConfig({
  schema: "./lib/db/schema/**/*.ts",
  dialect: "postgresql",
  out: "./lib/db/migrations",
  dbCredentials: {
    url: env.DATABASE_URL,
  },
});