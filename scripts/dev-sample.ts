import "./load-env";
import { and, eq } from "drizzle-orm";
import { appClock } from "../src/lib/clock";
import { getDb } from "../src/lib/db/client";
import { checkIns, comments, goals, reactions, users } from "../src/lib/db/schema";
import { addDays } from "../src/lib/logic/dates";

async function main() {
const url = process.env.DATABASE_URL ?? "";
if (!/localhost|127\.0\.0\.1/.test(url)) {
  console.error("Refusing to load sample check-ins into a non-local database.");
  process.exit(1);
}
if (process.env.ALLOW_SAMPLE_DATA !== "1") {
  console.error("Set ALLOW_SAMPLE_DATA=1 to insert local sample check-ins.");
  process.exit(1);
}

const db = getDb();
const { week } = appClock();
const weeks = Array.from({ length: 6 }, (_, index) => addDays(week, (index - 5) * 7));

const goalRows = await db.select().from(goals).where(eq(goals.title, "The Rolex Swap")).limit(1);
const goal = goalRows[0];
if (!goal) {
  console.error("Seed the goals first: npm run db:seed");
  process.exit(1);
}

await db
  .update(goals)
  .set({ startedAt: weeks[0], targetDate: addDays(weeks[0]!, 365), status: "active" })
  .where(eq(goals.id, goal.id));

const people = await db.select().from(users);
const drew = people.find((person) => person.loginName === "drew");
const kareem = people.find((person) => person.loginName === "kareem");
if (!drew || !kareem) {
  console.error("Seed the users first.");
  process.exit(1);
}

const drewWeeks = [
  { income: 620000, rating: 6, actions: "Sent the two retainers that had been sitting in drafts. Followed the unsigned one the same afternoon.", wins: "One deposit landed the same day.", blockers: "The second contract is still with their lawyer.", commitments: "Get the second signature, and keep Thursday clear for delivery." },
  { income: 840000, rating: 8, actions: "Delivered the October scope and wrote the next proposal while it was still warm.", wins: "They asked for a second engagement before the invoice was paid.", blockers: "I let Slack eat the morning.", commitments: "Three outbound conversations. No new work until those are booked." },
  { income: 410000, rating: 4, actions: "Mostly repair. Rewrote a section a client rejected and chased two quiet leads.", wins: "The rewrite was accepted without another round.", blockers: "Energy was low and I negotiated with myself all week.", commitments: "Ship the offer page. Stop opening the week without a number." },
  { income: 980000, rating: 8, actions: "Closed the offer-page leads and invoiced the work that had been done on trust.", wins: "First week that wasn't a one-off spike.", blockers: "Waiting on a wire that was 'sent Tuesday'.", commitments: "Collect that wire and book the on-site for next month." },
  { income: 730000, rating: 7, actions: "Ran the on-site prep and said no to a project that would have filled the calendar with the wrong work.", wins: "The no created room. Two better calls came in.", blockers: "Travel ate Wednesday.", commitments: "Protect Thursday. Three calls, then the proposal before noon Friday." },
  { income: 1125000, rating: 8, actions: "Thursday stayed clear. Sent the proposal the same day as the call and collected the wire from last week.", wins: "The week had a shape. The number followed.", blockers: "Still one contract sitting in legal.", commitments: "Close that contract. Start the next scope only after it's signed." },
];

const kareemWeeks = [
  { income: 540000, rating: 6, actions: "Called the list from last month. Booked two working sessions and killed a lead that was never going to pay.", wins: "Both sessions paid up front.", blockers: "I spent too long on a deck nobody asked for.", commitments: "No decks. Five conversations, and write down what they actually buy." },
  { income: 910000, rating: 8, actions: "Turned two conversations into retainers. Wrote the scope in their words, not mine.", wins: "Both signed inside the week.", blockers: "Delivery slipped a day because I overbooked Monday.", commitments: "Leave Monday morning empty. Deliver what is already sold." },
  { income: 680000, rating: 7, actions: "Delivered the retainers and asked each of them for one introduction.", wins: "One introduction already booked a call.", blockers: "The other went quiet.", commitments: "Follow that introduction once, then get back to delivery." },
  { income: 450000, rating: 5, actions: "A client paused. I filled the gap with small work instead of the pipeline.", wins: "Nothing bounced. Cash still came in.", blockers: "I avoided the harder calls.", commitments: "Ten calls. The pause is not the plan." },
  { income: 1020000, rating: 9, actions: "Made the calls. Two of them became work, and the paused client came back smaller but real.", wins: "Best week so far, and it was mostly the phone.", blockers: "I almost skipped Friday's review.", commitments: "Keep the Friday review. Write the number before anything else." },
  { income: 860000, rating: 7, actions: "Delivered, invoiced, and kept Friday's review. Did not add a new offer.", wins: "The week was boring in the right way.", blockers: "One invoice is still out.", commitments: "Collect it. Don't invent a new project to avoid the follow-up." },
];

async function upsert(
  userId: string,
  entries: typeof drewWeeks,
) {
  for (const [index, entry] of entries.entries()) {
    const values = {
      incomeCents: entry.income,
      actions: entry.actions,
      wins: entry.wins,
      blockers: entry.blockers,
      commitments: entry.commitments,
      rating: entry.rating,
      updatedAt: new Date(),
    };
    await db
      .insert(checkIns)
      .values({ goalId: goal!.id, userId, weekStart: weeks[index]!, ...values })
      .onConflictDoUpdate({
        target: [checkIns.goalId, checkIns.userId, checkIns.weekStart],
        set: values,
      });
  }
}

await upsert(drew.id, drewWeeks);
await upsert(kareem.id, kareemWeeks);

const drewLatest = await db
  .select()
  .from(checkIns)
  .where(and(eq(checkIns.goalId, goal.id), eq(checkIns.userId, drew.id), eq(checkIns.weekStart, weeks[5]!)))
  .limit(1);
const kareemLatest = await db
  .select()
  .from(checkIns)
  .where(and(eq(checkIns.goalId, goal.id), eq(checkIns.userId, kareem.id), eq(checkIns.weekStart, weeks[5]!)))
  .limit(1);

if (kareemLatest[0]) {
  const note = "Thursday stayed clear. That's the whole week. Protect it again.";
  const existing = await db.select().from(comments).where(eq(comments.checkInId, kareemLatest[0].id));
  if (!existing.some((comment) => comment.body === note)) {
    await db.insert(comments).values({ checkInId: kareemLatest[0].id, userId: drew.id, body: note });
  }
}
if (drewLatest[0]) {
  const existing = await db
    .select()
    .from(reactions)
    .where(and(eq(reactions.checkInId, drewLatest[0].id), eq(reactions.userId, kareem.id), eq(reactions.kind, "strong")));
  if (!existing[0]) {
    await db.insert(reactions).values({ checkInId: drewLatest[0].id, userId: kareem.id, kind: "strong" });
  }
}

console.log("Local sample check-ins written for the Rolex goal. This does not belong in production.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
