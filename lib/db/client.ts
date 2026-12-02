import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pgClient?: ReturnType<typeof postgres> };

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  return url;
}

function createDb() {
  // Reuse one pool across hot reloads in development.
  const client = globalForDb.pgClient ?? postgres(connectionString(), { max: 10, prepare: false });
  if (process.env.NODE_ENV !== "production") globalForDb.pgClient = client;
  return drizzle(client, { schema });
}

export type Db = ReturnType<typeof createDb>;

let instance: Db | null = null;

/**
 * Connects on first use, not on import, so `next build` can collect routes without database
 * secrets (for example on Netlify before environment variables are set).
 */
export const db: Db = new Proxy({} as Db, {
  get(_target, prop) {
    instance ??= createDb();
    const value = Reflect.get(instance, prop, instance);
    return typeof value === "function" ? value.bind(instance) : value;
  },
});
