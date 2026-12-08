import "./load-env";
import { eq, sql } from "drizzle-orm";
import { getDb } from "../src/lib/db/client";
import { users } from "../src/lib/db/schema";
import { hashPassword, passwordProblem } from "../src/lib/passwords";

async function main() {
const [who, password] = process.argv.slice(2);
if (!who || !password) {
  console.error("Usage: npm run password -- Drew 'a long password'");
  process.exit(1);
}
const problem = passwordProblem(password);
if (problem) {
  console.error(problem);
  process.exit(1);
}

const db = getDb();
const needle = who.trim().toLowerCase();
const rows = await db
  .select()
  .from(users)
  .where(sql`lower(${users.loginName}) = ${needle} or lower(${users.name}) = ${needle}`);
const user = rows.find((row) => row.loginName === needle) ?? rows[0];
if (!user) {
  console.error(`No user matches "${who}". Run npm run db:seed first. Login names are Drew and Kareem.`);
  process.exit(1);
}

await db
  .update(users)
  .set({ passwordHash: await hashPassword(password), failedAttempts: 0, lastFailedAt: null })
  .where(eq(users.id, user.id));

console.log(`Password updated for ${user.name}. They sign in with that name.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
