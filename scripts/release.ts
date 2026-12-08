import "./load-env";
import { applyMigrations } from "./migrate";
import { seedDatabase } from "./seed";

async function main() {
  if (process.env.VERCEL_ENV !== "production") {
    console.log("Skipping database migrate and seed because this is not a Vercel production build.");
    return;
  }
  if (!process.env.DATABASE_URL) {
    throw new Error(
      "DATABASE_URL must be available to the Vercel production build so migrations and the seed can run.",
    );
  }
  await applyMigrations();
  await seedDatabase();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
