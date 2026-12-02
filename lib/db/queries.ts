import "server-only";
import { and, desc, eq, sql } from "drizzle-orm";
import { VentureStateSchema, type Effect, type PhaseId, type VentureState } from "@/lib/state/venture-state";
import { db } from "./client";
import { decisions, generationJobs, usageLog, ventureSnapshots, ventures } from "./schema";

/*
 * All reads and writes of user data go through here. Drizzle connects as the postgres role,
 * which bypasses RLS, so every user facing query filters by userId explicitly.
 */

export class ConflictError extends Error {
  constructor() {
    super("The venture changed in another tab. Reload and try again.");
    this.name = "ConflictError";
  }
}

export type VentureRow = typeof ventures.$inferSelect;
export type JobRow = typeof generationJobs.$inferSelect;

export async function listVentures(userId: string) {
  return db
    .select({
      id: ventures.id,
      name: ventures.name,
      mode: ventures.mode,
      currentPhase: ventures.currentPhase,
      status: ventures.status,
      updatedAt: ventures.updatedAt,
    })
    .from(ventures)
    .where(eq(ventures.userId, userId))
    .orderBy(desc(ventures.updatedAt));
}

export async function getVenture(userId: string, ventureId: string): Promise<VentureRow | null> {
  const [row] = await db
    .select()
    .from(ventures)
    .where(and(eq(ventures.id, ventureId), eq(ventures.userId, userId)))
    .limit(1);
  return row ?? null;
}

/** For trusted background jobs only (Inngest). Never call from a request handler. */
export async function getVentureInternal(ventureId: string): Promise<VentureRow | null> {
  const [row] = await db.select().from(ventures).where(eq(ventures.id, ventureId)).limit(1);
  return row ?? null;
}

export async function createVenture(userId: string, state: VentureState): Promise<VentureRow> {
  const valid = VentureStateSchema.parse(state);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(ventures)
      .values({
        id: valid.meta.ventureId,
        userId,
        name: valid.meta.name,
        mode: valid.meta.mode,
        currentPhase: valid.progress.currentPhase,
        status: valid.meta.status,
        state: valid,
      })
      .returning();
    await tx.insert(ventureSnapshots).values({
      ventureId: valid.meta.ventureId,
      phase: 0,
      reason: "created",
      state: valid,
    });
    return row!;
  });
}

export type StateWriteExtras = {
  decision?: { phase: PhaseId; choice: string; rationale: string | null; effects: Effect[] };
  snapshot?: { phase: PhaseId; reason: string };
};

/**
 * Saves a new venture state with optimistic concurrency. The state is re-validated against
 * the schema here, so nothing invalid ever reaches the database.
 */
export async function saveVentureState(
  ventureId: string,
  expectedVersion: number,
  next: VentureState,
  extras: StateWriteExtras = {},
): Promise<VentureRow> {
  const valid = VentureStateSchema.parse(next);
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(ventures)
      .set({
        state: valid,
        name: valid.meta.name,
        currentPhase: valid.progress.currentPhase,
        status: valid.meta.status,
        stateVersion: sql`${ventures.stateVersion} + 1`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(ventures.id, ventureId), eq(ventures.stateVersion, expectedVersion)))
      .returning();
    if (!row) throw new ConflictError();

    if (extras.decision) {
      await tx.insert(decisions).values({ ventureId, ...extras.decision });
    }
    if (extras.snapshot) {
      await tx.insert(ventureSnapshots).values({ ventureId, ...extras.snapshot, state: valid });
    }
    return row;
  });
}

export async function listSnapshots(userId: string, ventureId: string) {
  const venture = await getVenture(userId, ventureId);
  if (!venture) return [];
  return db
    .select({
      id: ventureSnapshots.id,
      phase: ventureSnapshots.phase,
      reason: ventureSnapshots.reason,
      createdAt: ventureSnapshots.createdAt,
    })
    .from(ventureSnapshots)
    .where(eq(ventureSnapshots.ventureId, ventureId))
    .orderBy(desc(ventureSnapshots.createdAt));
}

export async function getSnapshot(userId: string, ventureId: string, snapshotId: string) {
  const venture = await getVenture(userId, ventureId);
  if (!venture) return null;
  const [row] = await db
    .select()
    .from(ventureSnapshots)
    .where(and(eq(ventureSnapshots.id, snapshotId), eq(ventureSnapshots.ventureId, ventureId)))
    .limit(1);
  return row ?? null;
}

/* ---------- Jobs ---------- */

export async function createJob(values: {
  ventureId: string;
  kind: string;
  provider: string;
  model?: string | null;
  input?: unknown;
}): Promise<JobRow> {
  const [row] = await db.insert(generationJobs).values(values).returning();
  return row!;
}

export async function getJobForUser(userId: string, jobId: string): Promise<JobRow | null> {
  const [row] = await db
    .select({ job: generationJobs })
    .from(generationJobs)
    .innerJoin(ventures, eq(ventures.id, generationJobs.ventureId))
    .where(and(eq(generationJobs.id, jobId), eq(ventures.userId, userId)))
    .limit(1);
  return row?.job ?? null;
}

export async function updateJob(
  jobId: string,
  patch: Partial<Pick<JobRow, "status" | "provider" | "model" | "requestId" | "costUsd" | "outputUrl" | "error">>,
): Promise<void> {
  await db
    .update(generationJobs)
    .set({ ...patch, updatedAt: sql`now()` })
    .where(eq(generationJobs.id, jobId));
}

export async function latestJob(userId: string, ventureId: string, kind: string): Promise<JobRow | null> {
  const [row] = await db
    .select({ job: generationJobs })
    .from(generationJobs)
    .innerJoin(ventures, eq(ventures.id, generationJobs.ventureId))
    .where(and(eq(generationJobs.ventureId, ventureId), eq(generationJobs.kind, kind), eq(ventures.userId, userId)))
    .orderBy(desc(generationJobs.createdAt))
    .limit(1);
  return row?.job ?? null;
}

/* ---------- Usage ---------- */

export type UsageEntry = typeof usageLog.$inferInsert;

export async function insertUsage(entry: UsageEntry): Promise<void> {
  await db.insert(usageLog).values(entry);
}

export async function ventureCostUsd(ventureId: string): Promise<number> {
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${usageLog.costUsd}), 0)` })
    .from(usageLog)
    .where(eq(usageLog.ventureId, ventureId));
  return Number(row?.total ?? 0);
}
