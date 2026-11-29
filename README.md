# Keystone Launch Lab

A startup simulation: a founder enters a product idea and is walked through 13 phases, from
idea intake to an investor demo day, leaving with a business plan, pitch deck, financial model
and finished ads. See `PRODUCT_SPEC.md` for the product and `CLAUDE.md` for how the code is organized.

## Run it locally

Requirements: Node 20.9+, pnpm 10, Docker.

```bash
pnpm install
pnpm db:start                     # local Supabase (Postgres, Auth, Storage, Mailpit)
cp .env.example .env.local        # paste keys from: npx supabase status -o env
pnpm db:reset                     # apply migrations
pnpm dev                          # http://localhost:3000
pnpm inngest:dev                  # in a second terminal: background jobs
```

Sign in with any email; the magic link arrives in Mailpit at http://127.0.0.1:54324.
Without `ANTHROPIC_API_KEY`, a deterministic fake AI provider is used at zero cost.

## Tests

```bash
pnpm test        # unit tests (engine, AI layer, content rules)
pnpm test:e2e    # full flow in a browser; needs Supabase and the Inngest dev server running
```
