CREATE TABLE "artifacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"type" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"file_url" text,
	"stale" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "artifacts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "benchmarks" (
	"archetype" text NOT NULL,
	"channel" text NOT NULL,
	"metric" text NOT NULL,
	"low" numeric NOT NULL,
	"mid" numeric NOT NULL,
	"high" numeric NOT NULL,
	"source" text NOT NULL,
	CONSTRAINT "benchmarks_archetype_channel_metric_pk" PRIMARY KEY("archetype","channel","metric")
);
--> statement-breakpoint
ALTER TABLE "benchmarks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "competitors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"name" text NOT NULL,
	"website" text,
	"data" jsonb NOT NULL,
	"confidence" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "competitors" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"phase" integer NOT NULL,
	"choice" text NOT NULL,
	"rationale" text,
	"effects" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"week" integer NOT NULL,
	"card_id" text NOT NULL,
	"response" text,
	"effects" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "generation_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"provider" text NOT NULL,
	"model" text,
	"request_id" text,
	"status" text DEFAULT 'queued' NOT NULL,
	"input" jsonb,
	"cost_usd" numeric(12, 6),
	"output_url" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "generation_jobs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"persona" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"phase" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "messages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"phase" integer NOT NULL,
	"dimension" text NOT NULL,
	"score" integer NOT NULL,
	"evidence" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "scores" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"url" text NOT NULL,
	"title" text,
	"retrieved_at" timestamp with time zone NOT NULL,
	"used_for" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sources" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "usage_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid,
	"provider" text NOT NULL,
	"model" text,
	"operation" text NOT NULL,
	"tokens_in" integer DEFAULT 0 NOT NULL,
	"tokens_out" integer DEFAULT 0 NOT NULL,
	"cache_read_tokens" integer DEFAULT 0 NOT NULL,
	"cache_write_tokens" integer DEFAULT 0 NOT NULL,
	"cost_usd" numeric(12, 6) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "usage_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"plan" text DEFAULT 'free' NOT NULL,
	"credits" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "venture_snapshots" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"venture_id" uuid NOT NULL,
	"phase" integer NOT NULL,
	"reason" text NOT NULL,
	"state" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "venture_snapshots" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ventures" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"archetype" text,
	"mode" text NOT NULL,
	"current_phase" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"state" jsonb NOT NULL,
	"state_version" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ventures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "artifacts" ADD CONSTRAINT "artifacts_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "competitors" ADD CONSTRAINT "competitors_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decisions" ADD CONSTRAINT "decisions_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_jobs" ADD CONSTRAINT "generation_jobs_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scores" ADD CONSTRAINT "scores_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sources" ADD CONSTRAINT "sources_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "usage_log" ADD CONSTRAINT "usage_log_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "venture_snapshots" ADD CONSTRAINT "venture_snapshots_venture_id_ventures_id_fk" FOREIGN KEY ("venture_id") REFERENCES "public"."ventures"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ventures" ADD CONSTRAINT "ventures_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "artifacts_venture_idx" ON "artifacts" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "competitors_venture_idx" ON "competitors" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "decisions_venture_idx" ON "decisions" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "events_venture_idx" ON "events" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "jobs_venture_idx" ON "generation_jobs" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "messages_venture_idx" ON "messages" USING btree ("venture_id","phase");--> statement-breakpoint
CREATE INDEX "scores_venture_idx" ON "scores" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "sources_venture_idx" ON "sources" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "usage_venture_idx" ON "usage_log" USING btree ("venture_id");--> statement-breakpoint
CREATE INDEX "snapshots_venture_idx" ON "venture_snapshots" USING btree ("venture_id","phase");--> statement-breakpoint
CREATE INDEX "ventures_user_idx" ON "ventures" USING btree ("user_id");--> statement-breakpoint
CREATE POLICY "artifacts_owner_all" ON "artifacts" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "artifacts"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "artifacts"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "benchmarks_read" ON "benchmarks" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "competitors_owner_all" ON "competitors" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "competitors"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "competitors"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "decisions_owner_all" ON "decisions" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "decisions"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "decisions"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "events_owner_all" ON "events" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "events"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "events"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "generation_jobs_owner_all" ON "generation_jobs" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "generation_jobs"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "generation_jobs"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "messages_owner_all" ON "messages" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "messages"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "messages"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "scores_owner_all" ON "scores" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "scores"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "scores"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "sources_owner_all" ON "sources" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "sources"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "sources"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "users_self_read" ON "users" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("users"."id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "venture_snapshots_owner_all" ON "venture_snapshots" AS PERMISSIVE FOR ALL TO "authenticated" USING (exists (select 1 from public.ventures v where v.id = "venture_snapshots"."venture_id" and v.user_id = (select auth.uid()))) WITH CHECK (exists (select 1 from public.ventures v where v.id = "venture_snapshots"."venture_id" and v.user_id = (select auth.uid())));--> statement-breakpoint
CREATE POLICY "ventures_owner_all" ON "ventures" AS PERMISSIVE FOR ALL TO "authenticated" USING ("ventures"."user_id" = (select auth.uid())) WITH CHECK ("ventures"."user_id" = (select auth.uid()));