import { sql, type SQL } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgPolicy,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { authenticatedRole, authUid, authUsers } from "drizzle-orm/supabase";
import type { Effect, VentureState } from "@/lib/state/venture-state";

/*
 * Tables from the spec, with three additions agreed with Ryan:
 *  - ventures.state holds the live venture state (snapshots are history for rewind)
 *  - users.id is the Supabase Auth user id (profile row, not a second account store)
 *  - generation_jobs.kind/error/input so it can track any background AI job, not only Higgsfield
 *
 * Row level security is on for every table. The server uses Drizzle over a direct Postgres
 * connection, which bypasses RLS, so every query in /lib/db/queries.ts also filters by user.
 */

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const money = (name: string) => numeric(name, { precision: 12, scale: 6, mode: "number" });

/** Policy: row belongs to a venture owned by the signed in user. */
const ownsVenture = (ventureId: AnyPgColumn): SQL =>
  sql`exists (select 1 from public.ventures v where v.id = ${ventureId} and v.user_id = ${authUid})`;

const ventureOwnerPolicies = (table: string, ventureId: AnyPgColumn) => [
  pgPolicy(`${table}_owner_all`, {
    for: "all",
    to: authenticatedRole,
    using: ownsVenture(ventureId),
    withCheck: ownsVenture(ventureId),
  }),
];

export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    plan: text("plan").notNull().default("free"),
    credits: integer("credits").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    pgPolicy("users_self_read", { for: "select", to: authenticatedRole, using: sql`${t.id} = ${authUid}` }),
  ],
).enableRLS();

export const ventures = pgTable(
  "ventures",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    archetype: text("archetype"),
    mode: text("mode", { enum: ["guided", "sprint", "hardcore"] }).notNull(),
    currentPhase: integer("current_phase").notNull().default(0),
    status: text("status", { enum: ["active", "ended", "completed"] }).notNull().default("active"),
    state: jsonb("state").$type<VentureState>().notNull(),
    /** Optimistic concurrency: bumped on every state write. */
    stateVersion: integer("state_version").notNull().default(1),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("ventures_user_idx").on(t.userId),
    pgPolicy("ventures_owner_all", {
      for: "all",
      to: authenticatedRole,
      using: sql`${t.userId} = ${authUid}`,
      withCheck: sql`${t.userId} = ${authUid}`,
    }),
  ],
).enableRLS();

const ventureFk = () =>
  uuid("venture_id")
    .notNull()
    .references(() => ventures.id, { onDelete: "cascade" });

export const ventureSnapshots = pgTable(
  "venture_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    phase: integer("phase").notNull(),
    /** Why the snapshot was taken, e.g. created or phase_completed. */
    reason: text("reason").notNull(),
    state: jsonb("state").$type<VentureState>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("snapshots_venture_idx").on(t.ventureId, t.phase), ...ventureOwnerPolicies("venture_snapshots", t.ventureId)],
).enableRLS();

export const decisions = pgTable(
  "decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    phase: integer("phase").notNull(),
    choice: text("choice").notNull(),
    rationale: text("rationale"),
    effects: jsonb("effects").$type<Effect[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("decisions_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("decisions", t.ventureId)],
).enableRLS();

export const competitors = pgTable(
  "competitors",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    name: text("name").notNull(),
    website: text("website"),
    data: jsonb("data").notNull(),
    confidence: text("confidence", { enum: ["high", "medium", "low", "unverified"] }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("competitors_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("competitors", t.ventureId)],
).enableRLS();

export const sources = pgTable(
  "sources",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    url: text("url").notNull(),
    title: text("title"),
    retrievedAt: timestamp("retrieved_at", { withTimezone: true }).notNull(),
    usedFor: text("used_for").notNull(),
  },
  (t) => [index("sources_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("sources", t.ventureId)],
).enableRLS();

export const messages = pgTable(
  "messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    persona: text("persona").notNull(),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    phase: integer("phase").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("messages_venture_idx").on(t.ventureId, t.phase), ...ventureOwnerPolicies("messages", t.ventureId)],
).enableRLS();

export const artifacts = pgTable(
  "artifacts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    type: text("type").notNull(),
    version: integer("version").notNull().default(1),
    fileUrl: text("file_url"),
    stale: boolean("stale").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("artifacts_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("artifacts", t.ventureId)],
).enableRLS();

export const generationJobs = pgTable(
  "generation_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    /** e.g. phase_build_draft, ad_video */
    kind: text("kind").notNull(),
    provider: text("provider").notNull(),
    model: text("model"),
    requestId: text("request_id"),
    status: text("status", { enum: ["queued", "running", "succeeded", "failed"] }).notNull().default("queued"),
    input: jsonb("input"),
    costUsd: money("cost_usd"),
    outputUrl: text("output_url"),
    error: text("error"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("jobs_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("generation_jobs", t.ventureId)],
).enableRLS();

export const scores = pgTable(
  "scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    phase: integer("phase").notNull(),
    dimension: text("dimension").notNull(),
    score: integer("score").notNull(),
    evidence: jsonb("evidence").$type<string[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("scores_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("scores", t.ventureId)],
).enableRLS();

export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ventureId: ventureFk(),
    week: integer("week").notNull(),
    cardId: text("card_id").notNull(),
    response: text("response"),
    effects: jsonb("effects").$type<Effect[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("events_venture_idx").on(t.ventureId), ...ventureOwnerPolicies("events", t.ventureId)],
).enableRLS();

/** Shared reference data. Readable by any signed in user, written only by the server. */
export const benchmarks = pgTable(
  "benchmarks",
  {
    archetype: text("archetype").notNull(),
    channel: text("channel").notNull(),
    metric: text("metric").notNull(),
    low: numeric("low", { mode: "number" }).notNull(),
    mid: numeric("mid", { mode: "number" }).notNull(),
    high: numeric("high", { mode: "number" }).notNull(),
    source: text("source").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.archetype, t.channel, t.metric] }),
    pgPolicy("benchmarks_read", { for: "select", to: authenticatedRole, using: sql`true` }),
  ],
).enableRLS();

export const usageLog = pgTable(
  "usage_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Nullable: some calls (cached shared research) are not tied to one venture. */
    ventureId: uuid("venture_id").references(() => ventures.id, { onDelete: "set null" }),
    provider: text("provider").notNull(),
    model: text("model"),
    operation: text("operation").notNull(),
    tokensIn: integer("tokens_in").notNull().default(0),
    tokensOut: integer("tokens_out").notNull().default(0),
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    cacheWriteTokens: integer("cache_write_tokens").notNull().default(0),
    costUsd: money("cost_usd").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("usage_venture_idx").on(t.ventureId)],
  // No policies: RLS on with no policy means only the server (postgres role) can read it.
).enableRLS();

/**
 * Research results cached for 7 days and shared across users when the query matches
 * (spec: cost controls). Holds only public web research, never private venture data.
 * Server only: RLS on, no policies.
 */
export const researchCache = pgTable(
  "research_cache",
  {
    key: text("key").primaryKey(),
    operation: text("operation").notNull(),
    model: text("model").notNull(),
    data: jsonb("data").notNull(),
    sources: jsonb("sources").$type<{ url: string; title: string | null }[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("research_cache_created_idx").on(t.createdAt)],
).enableRLS();
