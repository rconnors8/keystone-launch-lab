CREATE TABLE "research_cache" (
	"key" text PRIMARY KEY NOT NULL,
	"operation" text NOT NULL,
	"model" text NOT NULL,
	"data" jsonb NOT NULL,
	"sources" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "research_cache" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE INDEX "research_cache_created_idx" ON "research_cache" USING btree ("created_at");