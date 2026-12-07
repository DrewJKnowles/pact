import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  checkIns,
  comments,
  goalImages,
  goals,
  media,
  reactions,
  users,
} from "@/lib/db/schema";

export async function listPeople() {
  return getDb()
    .select({
      id: users.id,
      loginName: users.loginName,
      name: users.name,
      avatarMediaId: users.avatarMediaId,
      sortOrder: users.sortOrder,
    })
    .from(users)
    .orderBy(asc(users.sortOrder), asc(users.name));
}

export async function listGoals() {
  return getDb().select().from(goals).orderBy(asc(goals.position));
}

export async function getGoal(id: string) {
  const rows = await getDb().select().from(goals).where(eq(goals.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function goalImagesFor(goalId: string) {
  return getDb()
    .select({
      id: goalImages.id,
      mediaId: goalImages.mediaId,
      caption: goalImages.caption,
      sortOrder: goalImages.sortOrder,
      contentType: media.contentType,
    })
    .from(goalImages)
    .innerJoin(media, eq(goalImages.mediaId, media.id))
    .where(eq(goalImages.goalId, goalId))
    .orderBy(asc(goalImages.sortOrder), asc(goalImages.id));
}

export async function checkInsForGoal(goalId: string) {
  return getDb()
    .select()
    .from(checkIns)
    .where(eq(checkIns.goalId, goalId))
    .orderBy(asc(checkIns.weekStart));
}

export async function commentsFor(checkInIds: string[]) {
  if (checkInIds.length === 0) return [];
  return getDb()
    .select({
      id: comments.id,
      checkInId: comments.checkInId,
      body: comments.body,
      createdAt: comments.createdAt,
      authorId: users.id,
      authorName: users.name,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(inArray(comments.checkInId, checkInIds))
    .orderBy(asc(comments.createdAt));
}

export async function reactionsFor(checkInIds: string[]) {
  if (checkInIds.length === 0) return [];
  return getDb()
    .select({
      id: reactions.id,
      checkInId: reactions.checkInId,
      userId: reactions.userId,
      kind: reactions.kind,
    })
    .from(reactions)
    .where(inArray(reactions.checkInId, checkInIds));
}
