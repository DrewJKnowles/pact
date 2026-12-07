import "./load-env";
import { and, eq, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { appClock } from "../src/lib/clock";
import { getPool } from "../src/lib/db/client";
import * as schema from "../src/lib/db/schema";
import { goalImages, goals, media, users } from "../src/lib/db/schema";
import { addDays } from "../src/lib/logic/dates";
import { hashPassword, initialPasswordToSet, passwordProblem } from "../src/lib/passwords";

const PEOPLE = [
  { loginName: "drew", name: "Drew Knowles", sortOrder: 1, env: "DREW_PASSWORD" },
  { loginName: "kareem", name: "Kareem", sortOrder: 2, env: "KAREEM_PASSWORD" },
] as const;

const VISIONS: Record<string, { file: string; caption: string }[]> = {
  "The Rolex Swap": [
    { file: "watch.svg", caption: "The thing we are buying each other." },
    { file: "watch-detail.svg", caption: "Steel, quiet, earned." },
  ],
  Porsches: [{ file: "car.svg", caption: "After the swap." }],
};

export async function seedDatabase() {
  const pool = getPool();
  const db = drizzle(pool, { schema });
  try {
    await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(8142026)`);

      for (const person of PEOPLE) {
        const existing = await tx.select().from(users).where(eq(users.loginName, person.loginName)).limit(1);
        const password = initialPasswordToSet(existing[0]?.passwordHash, process.env[person.env]);
        let passwordHash: string | null = null;
        if (password) {
          const problem = passwordProblem(password);
          if (problem) throw new Error(`${person.env}: ${problem}`);
          passwordHash = await hashPassword(password);
        }

        if (!existing[0]) {
          await tx
            .insert(users)
            .values({
              loginName: person.loginName,
              name: person.name,
              sortOrder: person.sortOrder,
              passwordHash,
            })
            .onConflictDoNothing({ target: users.loginName });
          if (passwordHash) {
            await tx
              .update(users)
              .set({ passwordHash, failedAttempts: 0, lastFailedAt: null })
              .where(and(eq(users.loginName, person.loginName), isNull(users.passwordHash)));
          }
          console.log(
            passwordHash
              ? `Created ${person.name} and set the initial password.`
              : `Created ${person.name} with no password yet. Set ${person.env} and redeploy, or run npm run password.`,
          );
          continue;
        }

        if (!passwordHash) {
          console.log(
            existing[0].passwordHash
              ? `${person.name} already has a password; left it unchanged.`
              : `${person.name} still has no password. Set ${person.env} and redeploy, or run npm run password.`,
          );
          continue;
        }

        const updated = await tx
          .update(users)
          .set({ passwordHash, failedAttempts: 0, lastFailedAt: null })
          .where(and(eq(users.id, existing[0].id), isNull(users.passwordHash)))
          .returning({ id: users.id });
        console.log(
          updated.length > 0
            ? `Set the initial password for ${person.name}.`
            : `${person.name} already has a password; left it unchanged.`,
        );
      }

      const existingGoals = await tx.select({ id: goals.id }).from(goals);
      if (existingGoals.length === 0) {
        const { today } = appClock();
        await tx.insert(goals).values([
          {
            position: 1,
            title: "The Rolex Swap",
            description:
              "Drew and Kareem each make $300,000. When both have hit it, Drew buys Kareem a $15,000 Rolex and Kareem buys Drew a $15,000 Rolex.",
            reward: "A $15,000 Rolex each",
            targetCents: 30_000_000,
            status: "active",
            startedAt: today,
            targetDate: addDays(today, 365),
          },
          {
            position: 2,
            title: "Porsches",
            description:
              "After the Rolex swap, the next goal is buying Porsches — one each. Set the dollar target when you know which cars, and what it will take.",
            reward: "A Porsche each",
            targetCents: null,
            status: "upcoming",
          },
        ]);
        console.log("Created Goal 1 and Goal 2.");
      } else {
        console.log("Goals already exist; left them unchanged.");
      }

      const seeded = await tx.select().from(goals);
      for (const goal of seeded) {
        const images = VISIONS[goal.title];
        if (!images) continue;
        const already = await tx.select({ id: goalImages.id }).from(goalImages).where(eq(goalImages.goalId, goal.id));
        if (already.length > 0) continue;
        for (const [index, image] of images.entries()) {
          const [saved] = await tx
            .insert(media)
            .values({ storage: "static", pathname: image.file, contentType: "image/svg+xml" })
            .returning({ id: media.id });
          await tx.insert(goalImages).values({
            goalId: goal.id,
            mediaId: saved.id,
            sortOrder: index,
            caption: image.caption,
          });
        }
        console.log(`Attached starter images to ${goal.title}.`);
      }
    });
  } finally {
    await pool.end();
  }
}

if (process.argv[1]?.split(/[/\\]/).pop() === "seed.ts") {
  seedDatabase().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
