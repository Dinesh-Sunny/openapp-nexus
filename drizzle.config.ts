import { defineConfig } from "drizzle-kit";

try {
  process.loadEnvFile(".env");
} catch {
  // No .env file; rely on the process environment.
}

// Migrations need a direct connection; the app uses the pooled DATABASE_URL.
// `db:generate` works offline, so fall back to the local placeholder when unset.
const url =
  process.env.DATABASE_URL_UNPOOLED ??
  process.env.DATABASE_URL ??
  "postgres://openapp:openapp@127.0.0.1:5432/openapp";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/*.ts",
  out: "./drizzle",
  dbCredentials: { url },
});
