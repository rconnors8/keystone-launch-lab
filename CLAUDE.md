# LaunchLab: context for every session

Read this first. `PRODUCT_SPEC.md` is the source of truth; this file is the working summary.
If the spec is unclear or contradicts itself, ask Ryan instead of guessing.

## Product in one paragraph

LaunchLab ("working name") is a web app where a founder types a product idea and is walked
through a realistic startup simulation. The app places the idea in an industry, researches the
real companies it would compete with (every fact sourced), and runs the founder through 13
phases (0 to 12) in 4 acts. They leave with a business plan, a 12 slide pitch deck, a 3 year
financial model, a competitor battlecard, a GTM plan, finished ads (Higgsfield), and a
readiness scorecard. First users: student and first time founders. Modes: Guided, Sprint, Hardcore.

## Phases

| Act | # | Phase |
| --- | --- | --- |
| Understand | 0 | Idea intake |
| | 1 | Industry placement |
| | 2 | Competitor research |
| | 3 | Customer discovery |
| Design | 4 | Product and pricing |
| | 5 | Financial model |
| | 6 | Brand identity |
| Launch | 7 | Ad studio |
| | 8 | Go to market sim |
| | 9 | Business plan |
| Raise | 10 | Fundraising plan |
| | 11 | Pitch deck and rehearsal |
| | 12 | Outcome report |

Every phase runs the same loop: **Learn → Decide → Build → React**.
Phases unlock in order the first time. After completion a user can jump back; downstream
artifacts are flagged stale and offered a refresh. A snapshot of venture state is saved after
every phase so the user can rewind.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js App Router, TypeScript (strict) |
| UI | Tailwind CSS, shadcn/ui, Recharts |
| DB, auth, storage | Supabase (Postgres, Auth, Storage) |
| ORM, validation | Drizzle ORM, Zod (same schemas validate AI output) |
| Background jobs | Inngest |
| AI | `@anthropic-ai/sdk` (Claude API, web search + web fetch server tools, streaming) |
| Ads and visuals | Higgsfield API over HTTPS (api.higgsfield.ai, key id + secret) |
| Documents | pptxgenjs, docx, ExcelJS, a PDF converter |
| Payments | Stripe (Milestone 6) |
| Hosting | Vercel |
| Tests | Vitest (unit), Playwright (e2e smoke) |

## Folder layout

```
/app                  pages and route handlers (App Router)
/components           UI components (shadcn/ui under /components/ui)
/lib/engine           simulation engine: PURE functions, no I/O, fully unit tested
/lib/state            venture state Zod schema + types (shared by engine, AI, DB)
/lib/ai               prompts, output schemas, model routing; one file per phase
/lib/ai/models.ts     THE ONLY place model ids and prices live
/lib/db               Drizzle schema, client, queries
/lib/integrations     Higgsfield, Stripe, Supabase storage
/lib/exports          deck, plan, model and PDF builders
/lib/usage            token + cost logging helpers (every AI and Higgsfield call)
/inngest              Inngest client and functions
/content              lessons, rubrics, event decks, benchmark tables (versioned JSON/MD)
/tests                Vitest unit tests mirror /lib; /tests/e2e for Playwright
```

## Non negotiable rules

1. **Engine is pure.** `/lib/engine` exports typed functions `(state, decision) => newState`.
   No network, no DB, no `Date.now()` or `Math.random()` (randomness comes from a seeded RNG
   passed in). Math and rules decide outcomes; Claude only writes text, drafts and personas.
   Numeric scoring checks are code, not AI.
2. **Validated AI output.** Every AI call that changes venture state returns JSON validated
   against a Zod schema before it is saved. Use structured outputs (`output_config.format`);
   never parse free text by guesswork. Invalid output is rejected and retried, never saved.
3. **Sourced facts.** Every competitor or market fact carries a source URL or is labeled
   `unverified`. Never invent data. The schema enforces this (a `SourcedFact` type).
4. **Simulated is labeled.** Anything simulated (traction, investor reactions, events) is
   labeled "simulated" in the UI and in every export. The deck never presents simulated
   results as real; it uses targets or a separate plan slide.
5. **One model config, full cost logging.** Model ids and prices live only in
   `/lib/ai/models.ts`. Every Claude and Higgsfield call goes through a wrapper that writes a
   `usage_log` row (venture id, provider, model, tokens in/out, cost USD).
6. **No em dashes and no hyphens in user facing copy** (UI strings, lessons, prompts that
   produce user facing text, exports). Code identifiers and internal docs are exempt.
   Write "pre seed", "first time", "go to market".
7. Secrets only in `.env.local` (git ignored). Keep `.env.example` current with every var.
8. Personas are fictional. They may reference real companies as competitors, never speak as a
   real person or firm. Ads and decks never use competitor names, logos or likeness.

## Claude API conventions

- Model routing (per spec): large = `claude-opus-5-5` (research synthesis, business plan,
  investor panel); mid = `claude-sonnet-5-5` (mentor, interviews, drafts); small =
  `claude-haiku-5-5` (classification, grading checks, short replies).
- Opus 5.5 and Sonnet 5.5 reject forced `tool_choice` and disabled thinking: use structured
  outputs for JSON and tune `output_config.effort` instead. Opus 5.5 effort defaults to
  `medium`; set it explicitly per route.
- Research uses server tools `web_search_20260209` and `web_fetch_20260209`; store every
  result URL in `sources`.
- Venture state and persona instructions go in a cached prefix (`cache_control`). Keep that
  prefix byte stable (sorted keys, no timestamps).
- Stream mentor and persona replies. Always check `stop_reason` (handle `refusal`,
  `max_tokens`) before reading content.

## Coding conventions

- TypeScript strict, no `any` in `/lib`. Prefer `type` + Zod `z.infer`.
- Server only code imports `server-only`. Secrets never reach client bundles.
- Route handlers validate input with Zod and return typed JSON errors.
- Small, named, pure functions in the engine; each has tests for normal, edge and failure cases.
- DB access only through `/lib/db`. Row level security on every table keyed to the user.
- Commit messages: imperative, describe the why.

## Commands

(Filled in once Milestone 0 is scaffolded.)

## Current milestone

**Milestone 0, foundation** (planning, not started): Next.js app, auth, database, venture
state schema, phase framework (Learn, Decide, Build, React) with one placeholder phase
working end to end.

Roadmap: M1 phases 0 to 2 (the hook) · M2 phases 3 to 5 · M3 plan + deck exports ·
M4 brand + ad studio on Higgsfield · M5 launch sim, fundraising, rehearsal, outcome ·
M6 Stripe, landing, beta.

## Open decisions log

Record answers to open questions here as they are decided.
