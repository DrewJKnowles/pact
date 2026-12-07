"use server";

import { and, asc, desc, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { appClock } from "@/lib/clock";
import { isReactionKind } from "@/lib/constants";
import { getDb } from "@/lib/db";
import { checkIns, comments, goalImages, goals, media, reactions, users } from "@/lib/db/schema";
import { isMonday } from "@/lib/logic/dates";
import { lockoutDecision } from "@/lib/logic/progress";
import { parseDollars } from "@/lib/logic/money";
import { removeStored, storeImage } from "@/lib/media-store";
import { assertSameOrigin } from "@/lib/origin";
import { DUMMY_PASSWORD_HASH, hashPassword, passwordProblem, verifyPassword } from "@/lib/passwords";
import { readRequired, readText } from "@/lib/text";
import { clearSession, createSession, getSessionUser, type SessionUser } from "@/server/session";
import type { ActionState } from "@/lib/action-state";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function actor(): Promise<{ user: SessionUser } | ActionState> {
  try {
    await assertSameOrigin();
  } catch {
    return { error: "That request was blocked." };
  }
  const user = await getSessionUser();
  if (!user) return { error: "Sign in again to continue." };
  return { user };
}

function refresh(...paths: string[]) {
  for (const path of paths) revalidatePath(path);
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  try {
    await assertSameOrigin();
  } catch {
    return { error: "That request was blocked." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!name || !password) return { error: "Name or password is incorrect." };

  const db = getDb();
  const needle = name.toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .where(sql`lower(${users.loginName}) = ${needle} or lower(${users.name}) = ${needle}`);
  const user = rows.find((row) => row.loginName.toLowerCase() === needle) ?? rows[0];

  if (!user) {
    await verifyPassword(password, DUMMY_PASSWORD_HASH);
    return { error: "Name or password is incorrect." };
  }

  const decision = lockoutDecision(user.failedAttempts, user.lastFailedAt, new Date());
  if (decision.locked) return { error: "Too many attempts. Wait a few minutes and try again." };
  const attempts = decision.reset ? 0 : user.failedAttempts;
  const hash = user.passwordHash ?? DUMMY_PASSWORD_HASH;
  const ok = Boolean(user.passwordHash) && (await verifyPassword(password, hash));
  if (!ok) {
    await db
      .update(users)
      .set({ failedAttempts: attempts + 1, lastFailedAt: new Date() })
      .where(eq(users.id, user.id));
    return { error: "Name or password is incorrect." };
  }

  await db.update(users).set({ failedAttempts: 0, lastFailedAt: null }).where(eq(users.id, user.id));
  await createSession(user.id);
  redirect("/");
}

export async function logout(): Promise<void> {
  await assertSameOrigin();
  await clearSession();
  redirect("/login");
}

export async function saveCheckIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actor();
  if (!("user" in gate)) return gate;
  const week = String(formData.get("week") ?? "");
  if (!isMonday(week)) return { error: "Pick a real week." };
  const { week: current } = appClock();
  if (week > current) return { error: "You can't log a future week." };

  const income = parseDollars(String(formData.get("income") ?? ""));
  if (!income.ok) return { error: "Enter this week's income as a dollar amount. Zero is fine." };
  const actions = readRequired(formData.get("actions"), 4000, "Key actions");
  if (!actions.ok) return actions;
  const commitments = readRequired(formData.get("commitments"), 4000, "Next week's focus");
  if (!commitments.ok) return commitments;
  const wins = readText(formData.get("wins"), 4000);
  if (!wins.ok) return wins;
  const blockers = readText(formData.get("blockers"), 4000);
  if (!blockers.ok) return blockers;
  const rating = Number(formData.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
    return { error: "Rate the week from 1 to 10." };
  }

  const db = getDb();
  const active = await db.select().from(goals).where(eq(goals.status, "active")).limit(1);
  const goal = active[0];
  if (!goal) return { error: "Set a goal to active before logging a week." };

  const values = {
    incomeCents: income.cents,
    actions: actions.text,
    wins: wins.text,
    blockers: blockers.text,
    commitments: commitments.text,
    rating,
    updatedAt: new Date(),
  };
  await db
    .insert(checkIns)
    .values({ goalId: goal.id, userId: gate.user.id, weekStart: week, ...values })
    .onConflictDoUpdate({
      target: [checkIns.goalId, checkIns.userId, checkIns.weekStart],
      set: values,
    });

  refresh("/", "/check-ins", `/check-ins/${week}`, `/goals/${goal.id}`);
  return { ok: true };
}

export async function saveComment(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actor();
  if (!("user" in gate)) return gate;
  const checkInId = String(formData.get("checkInId") ?? "");
  if (!UUID.test(checkInId)) return { error: "That check-in is missing." };
  const body = readRequired(formData.get("body"), 2000, "A note");
  if (!body.ok) return body;

  const db = getDb();
  const rows = await db.select().from(checkIns).where(eq(checkIns.id, checkInId)).limit(1);
  const checkIn = rows[0];
  if (!checkIn) return { error: "That check-in is missing." };
  if (checkIn.userId === gate.user.id) return { error: "Leave the note on their check-in." };

  await db.insert(comments).values({ checkInId, userId: gate.user.id, body: body.text });
  refresh("/", "/check-ins", `/check-ins/${checkIn.weekStart}`);
  return { ok: true };
}

export async function toggleReaction(formData: FormData): Promise<void> {
  const gate = await actor();
  if (!("user" in gate)) return;
  const checkInId = String(formData.get("checkInId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (!UUID.test(checkInId) || !isReactionKind(kind)) return;

  const db = getDb();
  const rows = await db.select().from(checkIns).where(eq(checkIns.id, checkInId)).limit(1);
  const checkIn = rows[0];
  if (!checkIn || checkIn.userId === gate.user.id) return;

  const existing = await db
    .select()
    .from(reactions)
    .where(and(eq(reactions.checkInId, checkInId), eq(reactions.userId, gate.user.id), eq(reactions.kind, kind)))
    .limit(1);
  if (existing[0]) {
    await db.delete(reactions).where(eq(reactions.id, existing[0].id));
  } else {
    await db.insert(reactions).values({ checkInId, userId: gate.user.id, kind });
  }
  refresh(`/check-ins/${checkIn.weekStart}`);
}

function readDate(value: FormDataEntryValue | null): string | null | { error: string } {
  const text = String(value ?? "").trim();
  if (!text) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return { error: "Use a real date." };
  return text;
}

export async function saveGoal(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actor();
  if (!("user" in gate)) return gate;
  const title = readRequired(formData.get("title"), 120, "Title");
  if (!title.ok) return title;
  const description = readRequired(formData.get("description"), 4000, "The deal");
  if (!description.ok) return description;
  const reward = readRequired(formData.get("reward"), 240, "The reward");
  if (!reward.ok) return reward;

  const targetRaw = String(formData.get("target") ?? "").trim();
  let targetCents: number | null = null;
  if (targetRaw) {
    const parsed = parseDollars(targetRaw);
    if (!parsed.ok || parsed.cents <= 0) return { error: "Enter the target in dollars, or leave it blank." };
    targetCents = parsed.cents;
  }

  const targetDate = readDate(formData.get("targetDate"));
  if (targetDate && typeof targetDate === "object") return targetDate;
  const startedAt = readDate(formData.get("startedAt"));
  if (startedAt && typeof startedAt === "object") return startedAt;

  const status = String(formData.get("status") ?? "upcoming");
  if (status !== "active" && status !== "upcoming" && status !== "achieved") {
    return { error: "Pick a status." };
  }

  const idRaw = String(formData.get("id") ?? "");
  const db = getDb();
  const { today } = appClock();
  const nextStarted = startedAt ?? (status === "active" ? today : null);
  const achievedAt = status === "achieved" ? today : null;

  if (status === "active") {
    await db
      .update(goals)
      .set({ status: "upcoming" })
      .where(idRaw ? and(eq(goals.status, "active"), ne(goals.id, idRaw)) : eq(goals.status, "active"));
  }

  if (idRaw) {
    if (!UUID.test(idRaw)) return { error: "That goal is missing." };
    const existing = await db.select().from(goals).where(eq(goals.id, idRaw)).limit(1);
    if (!existing[0]) return { error: "That goal is missing." };
    await db
      .update(goals)
      .set({
        title: title.text,
        description: description.text,
        reward: reward.text,
        targetCents,
        targetDate,
        startedAt: nextStarted ?? existing[0].startedAt,
        status,
        achievedAt: status === "achieved" ? (existing[0].achievedAt ?? achievedAt) : null,
      })
      .where(eq(goals.id, idRaw));
    refresh("/", "/goals", `/goals/${idRaw}`);
    return { ok: true };
  }

  const last = await db.select({ position: goals.position }).from(goals).orderBy(desc(goals.position)).limit(1);
  const inserted = await db
    .insert(goals)
    .values({
      position: (last[0]?.position ?? 0) + 1,
      title: title.text,
      description: description.text,
      reward: reward.text,
      targetCents,
      targetDate,
      startedAt: nextStarted,
      status,
      achievedAt,
    })
    .returning({ id: goals.id });
  refresh("/", "/goals");
  redirect(`/goals/${inserted[0]?.id}`);
}

export async function achieveGoal(formData: FormData): Promise<void> {
  const gate = await actor();
  if (!("user" in gate)) return;
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const db = getDb();
  const rows = await db.select().from(goals).where(eq(goals.id, id)).limit(1);
  const goal = rows[0];
  if (!goal) return;
  const { today } = appClock();
  await db
    .update(goals)
    .set({ status: "achieved", achievedAt: goal.achievedAt ?? today })
    .where(eq(goals.id, id));

  if (formData.get("activateNext") === "on") {
    const upcoming = await db
      .select()
      .from(goals)
      .where(eq(goals.status, "upcoming"))
      .orderBy(asc(goals.position));
    const next = upcoming.find((item) => item.position > goal.position) ?? upcoming[0];
    if (next) {
      await db
        .update(goals)
        .set({ status: "active", startedAt: next.startedAt ?? today })
        .where(eq(goals.id, next.id));
    }
  }
  refresh("/", "/goals", `/goals/${id}`);
}

async function readUpload(formData: FormData) {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return null;
  return { bytes: Buffer.from(await file.arrayBuffer()), contentType: file.type || "application/octet-stream" };
}

export async function addGoalImage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actor();
  if (!("user" in gate)) return gate;
  const goalId = String(formData.get("goalId") ?? "");
  if (!UUID.test(goalId)) return { error: "That goal is missing." };
  const upload = await readUpload(formData);
  if (!upload) return { error: "Choose an image." };
  const caption = readText(formData.get("caption"), 160);
  if (!caption.ok) return caption;

  let stored: { storage: "local" | "blob"; pathname: string };
  try {
    stored = await storeImage(upload.bytes, upload.contentType);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "The image didn't save." };
  }

  const db = getDb();
  const [saved] = await db
    .insert(media)
    .values({
      storage: stored.storage,
      pathname: stored.pathname,
      contentType: upload.contentType,
      createdBy: gate.user.id,
    })
    .returning({ id: media.id });
  const last = await db
    .select({ sortOrder: goalImages.sortOrder })
    .from(goalImages)
    .where(eq(goalImages.goalId, goalId))
    .orderBy(desc(goalImages.sortOrder))
    .limit(1);
  await db.insert(goalImages).values({
    goalId,
    mediaId: saved.id,
    sortOrder: (last[0]?.sortOrder ?? 0) + 1,
    caption: caption.text || null,
  });
  refresh("/", `/goals/${goalId}`);
  return { ok: true };
}

export async function deleteGoalImage(formData: FormData): Promise<void> {
  const gate = await actor();
  if (!("user" in gate)) return;
  const imageId = String(formData.get("imageId") ?? "");
  if (!UUID.test(imageId)) return;
  const db = getDb();
  const rows = await db
    .select({
      goalId: goalImages.goalId,
      mediaId: media.id,
      storage: media.storage,
      pathname: media.pathname,
    })
    .from(goalImages)
    .innerJoin(media, eq(goalImages.mediaId, media.id))
    .where(eq(goalImages.id, imageId))
    .limit(1);
  const image = rows[0];
  if (!image) return;
  await removeStored(image.storage, image.pathname);
  await db.delete(media).where(eq(media.id, image.mediaId));
  refresh("/", `/goals/${image.goalId}`);
}

export async function saveProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const gate = await actor();
  if (!("user" in gate)) return gate;
  const name = readRequired(formData.get("name"), 80, "Name");
  if (!name.ok) return name;

  const db = getDb();
  const rows = await db.select().from(users).where(eq(users.id, gate.user.id)).limit(1);
  const current = rows[0];
  if (!current) return { error: "Sign in again to continue." };

  const nextPassword = String(formData.get("nextPassword") ?? "");
  const currentPassword = String(formData.get("currentPassword") ?? "");
  let passwordHash = current.passwordHash;
  if (nextPassword) {
    const problem = passwordProblem(nextPassword);
    if (problem) return { error: problem };
    if (!current.passwordHash || !(await verifyPassword(currentPassword, current.passwordHash))) {
      return { error: "Current password is incorrect." };
    }
    passwordHash = await hashPassword(nextPassword);
  }

  let avatarMediaId = current.avatarMediaId;
  if (formData.get("removeAvatar") === "on" && avatarMediaId) {
    const existing = await db.select().from(media).where(eq(media.id, avatarMediaId)).limit(1);
    if (existing[0]) {
      await removeStored(existing[0].storage, existing[0].pathname);
      await db.delete(media).where(eq(media.id, existing[0].id));
    }
    avatarMediaId = null;
  }

  const upload = await readUpload(formData);
  if (upload) {
    try {
      const stored = await storeImage(upload.bytes, upload.contentType);
      const [saved] = await db
        .insert(media)
        .values({
          storage: stored.storage,
          pathname: stored.pathname,
          contentType: upload.contentType,
          createdBy: gate.user.id,
        })
        .returning({ id: media.id });
      avatarMediaId = saved.id;
    } catch (error) {
      return { error: error instanceof Error ? error.message : "The photo didn't save." };
    }
  }

  await db
    .update(users)
    .set({ name: name.text, passwordHash, avatarMediaId })
    .where(eq(users.id, gate.user.id));
  refresh("/", "/profile");
  return { ok: true };
}
