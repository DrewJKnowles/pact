import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { media } from "@/lib/db/schema";
import { readStored } from "@/lib/media-store";
import { getSessionUser } from "@/server/session";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await context.params;
  if (!UUID.test(id)) return new Response("Not found", { status: 404 });

  const rows = await getDb().select().from(media).where(eq(media.id, id)).limit(1);
  const item = rows[0];
  if (!item) return new Response("Not found", { status: 404 });

  try {
    const file = await readStored(item.storage, item.pathname);
    if (!file) return new Response("Not found", { status: 404 });
    const body = file.stream instanceof Uint8Array || Buffer.isBuffer(file.stream) ? file.stream : file.stream;
    return new Response(body, {
      headers: {
        "Content-Type": file.contentType || item.contentType,
        "Cache-Control": "private, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
