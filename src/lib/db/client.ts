import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;

let database: Database | null = null;
let pool: Pool | null = null;

function isNeon(url: string): boolean {
  return url.includes(".neon.tech");
}

function isLocal(url: string): boolean {
  return /@(localhost|127\.0\.0\.1)(:|\/)/.test(url);
}

/**
 * Neon hosts use the HTTP driver so serverless invocations don't hold a TCP
 * socket. Local Postgres (and any non-Neon URL) uses node-postgres.
 * The query builder is the same; the Neon instance is typed as Database so
 * callers share one path. Migrations always use node-postgres.
 */
export function getDb(): Database {
  if (database) return database;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  if (isNeon(url)) {
    database = drizzleNeon(neon(url), { schema }) as unknown as Database;
    return database;
  }
  pool = new Pool({
    connectionString: url,
    max: 1,
    ssl: isLocal(url) ? undefined : { rejectUnauthorized: false },
  });
  database = drizzlePg(pool, { schema });
  return database;
}

export function getPool(): Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  return new Pool({
    connectionString: url,
    max: 1,
    ssl: isLocal(url) ? undefined : { rejectUnauthorized: false },
  });
}
