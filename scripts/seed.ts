import "./load-env";
import { eq } from "drizzle-orm";
import { appClock } from "../src/lib/clock";
import { getDb } from "../src/lib/db/client";
import { goalImages, goals, media, users } from "../src/lib/db/schema";
import { addDays } from "../src/lib/logic/dates";
import { hashPassword, passwordProblem } from "../src/lib/passwords";

async function main() {
const db = getDb();
const { today } = appClock();

const people = [
  { loginName: "drew", name: "Drew Knowles", sortOrder: 1, password: process.env.DREW_PASSWORD },
  { loginName: "kareem", name: "Kareem", sortOrder: 2, password: process.env.KAREEM_PASSWORD },
];

for (const person of people) {
  const existing = await db.select().from(users).where(eq(users.loginName, person.loginName)).limit(1);
  let passwordHash: string | null = null;
  if (person.password) {
    const problem = passwordProblem(person.password);
    if (problem) throw new Error(`${person.loginName}: ${problem}`);
    passwordHash = await hashPassword(person.password);
  }
  if (existing[0]) {
    await db
      .update(users)
      .set({
        name: existing[0].name || person.name,
        sortOrder: person.sortOrder,
        ...(passwordHash ? { passwordHash, failedAttempts: 0, lastFailedAt: null } : {}),
      })
      .where(eq(users.id, existing[0].id));
  } else {
    await db.insert(users).values({
      loginName: person.loginName,
      name: person.name,
      sortOrder: person.sortOrder,
      passwordHash,
    });
  }
}

const existingGoals = await db.select().from(goals);
if (existingGoals.length === 0) {
  await db.insert(goals).values([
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
}

const seeded = await db.select().from(goals);
const visions: Record<string, { file: string; caption: string }[]> = {
  "The Rolex Swap": [
    { file: "watch.svg", caption: "The thing we are buying each other." },
    { file: "watch-detail.svg", caption: "Steel, quiet, earned." },
  ],
  Porsches: [{ file: "car.svg", caption: "After the swap." }],
};

for (const goal of seeded) {
  const images = visions[goal.title];
  if (!images) continue;
  const already = await db.select().from(goalImages).where(eq(goalImages.goalId, goal.id));
  if (already.length > 0) continue;
  for (const [index, image] of images.entries()) {
    const [saved] = await db
      .insert(media)
      .values({ storage: "static", pathname: image.file, contentType: "image/svg+xml" })
      .returning({ id: media.id });
    await db.insert(goalImages).values({
      goalId: goal.id,
      mediaId: saved.id,
      sortOrder: index,
      caption: image.caption,
    });
  }
}

console.log("Seeded Drew, Kareem, and the two goals. No check-ins were added.");
if (!process.env.DREW_PASSWORD || !process.env.KAREEM_PASSWORD) {
  console.log("A password was missing. Set DREW_PASSWORD and KAREEM_PASSWORD, then run npm run password — or re-run db:seed.");
}
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
