# LaunchLab Product Specification

Working name, rename anytime. Nov 29, 2026 · @Ryan Connors

## Overview

LaunchLab is a web app where a founder types in a product idea and is walked through a realistic startup simulation that ends with real deliverables: a business plan, a VC ready pitch deck, a financial model, and finished ads.

The app places the idea in an industry, researches the real name brand companies it would compete with, and then runs the founder through every stage of bringing a product to market: customer discovery, pricing, financials, branding, advertising, go to market, fundraising and pitching. Each stage teaches the concept, forces a decision with real tradeoffs, builds a piece of the final package, and shows a simulated market or investor reaction.

**The promise:** walk in with an idea, walk out understanding your product, your competitors and your plan, holding the materials to actually pitch it.

**Three things the user learns:**

1. Their own product: who it is for, why they would buy it, what it costs to make and sell.
2. Their competitors: who they are, how they price, how they advertise, where they are weak.
3. Their business plan: how the pieces connect, and which assumptions carry the most risk.

**What the user walks away with:** a written business plan, a 12 slide pitch deck (PPTX and PDF), a 3 year financial model, a competitor battlecard, a go to market plan, at least 3 finished ads (image and video, made through Higgsfield), and a final readiness scorecard.

## Goals and success metrics

The product succeeds when a first time founder finishes the simulation in a few sittings and leaves with a deck they would actually send. Targets below are proposed starting points, to be tuned after the first 50 real users.

| Goal | Metric | Proposed target |
| --- | --- | --- |
| People finish | Share of started ventures that reach the outcome report | 40% |
| Fast to value | Time from idea entry to first competitor list | Under 3 minutes |
| Real outputs | Share of finishers who export the deck or plan | 70% |
| Accurate research | Competitor facts with a working source link | 95% |
| Learning | Readiness score gain from first attempt to final | Plus 20 points |
| Healthy unit cost | AI plus Higgsfield cost per completed venture | Under 25% of the price charged |
| Willingness to pay | Free to paid conversion after the free phases | 8% |

**Non goals for version 1:** live fundraising introductions, real ad buying, legal entity formation, and team (multiplayer) ventures. Each can come later.

## Users and personas

The first users are student and first time founders; universities and accelerators are the first paying institutions.

| Persona | Who they are | What they need from LaunchLab | Default mode |
| --- | --- | --- | --- |
| The student founder | College student with an idea and no business training | Learn the vocabulary and leave with a deck for a pitch competition | Guided |
| The side hustler | Working adult with a product idea and a small budget | Find out fast whether the idea is worth money, see real competitors | Sprint |
| The serious first timer | Ready to raise a pre seed round in the next 6 months | A defensible model, a tight deck, practice against hard investor questions | Hardcore |
| The instructor | Entrepreneurship professor or accelerator lead | Assign the sim to a cohort, see each student's progress and scores | Classroom (later) |

**Modes:**

- **Guided:** every phase opens with a short lesson and examples from the user's own industry. Mistakes are explained, not punished.
- **Sprint:** lessons collapse to one line, the AI drafts more, and the user mostly reviews and edits. Aim is the full package in about 90 minutes.
- **Hardcore:** realistic odds. Market events hit harder, investors reject weak answers, and runway can hit zero, which ends the venture and produces a postmortem.

## Core loop and simulation structure

The simulation is 13 phases (numbered 0 to 12) grouped into four acts, and every phase runs the same four step loop.

&#91;embedded content: simulation journey · 13 phases, 4 acts, 1 loop\]

**The four step loop:**

1. **Learn.** A short lesson written for the user's own industry, with real examples pulled from their competitors (for example, how Liquid Death prices against bottled water). Skippable in Sprint mode.
2. **Decide.** Two to four choices with real tradeoffs, or an open answer the AI grades. Every choice changes the venture state: cash, runway, positioning, risk.
3. **Build.** The AI drafts the phase's piece of the final package from the venture state; the user edits, regenerates or rewrites it. Nothing is final until the user approves it.
4. **React.** The simulation shows consequences: simulated customer reactions, market events, metric changes, and a phase score with specific feedback.

**The venture state** is one structured record that holds everything known about the venture (idea, industry, competitors, personas, prices, model, brand, ads, plan, scores). Every phase reads it and writes back to it, so later phases always build on earlier decisions. Snapshots are saved after each phase, so a user can rewind to any phase and try a different path.

**Navigation rules:** phases unlock in order the first time through. After a phase is complete the user can jump back, change a decision, and the app flags which later deliverables are now out of date and offers to refresh them.

## Phase by phase detail

Each phase below lists what the user does, what the AI does, the key decision, and what gets added to the final package.

### Act 1: Understand

**Phase 0: Idea intake**

- User enters: product name (or "unnamed"), one sentence description, longer description, who they think buys it, rough price, where they are based, budget they could put in, and their background. Optional product photos or sketches.
- AI asks up to 5 clarifying questions, only where answers change the simulation (for example, "Is this sold once or by subscription?").
- Output: a clean product brief the user approves. This seeds the venture state.

**Phase 1: Industry placement**

- AI classifies the idea: sector, industry, subindustry, NAICS code, and business model archetype (DTC consumer product, SaaS, marketplace, mobile app, hardware, local service, food and beverage, and so on).
- AI sizes the market two ways: top down from cited industry reports and bottom up from price times reachable customers. Shows TAM, SAM and SOM with every number linked to a source or labeled as an assumption.
- Decision: the user confirms or overrides the classification and picks a beachhead segment. The archetype chosen here loads the right templates, benchmarks and event deck for every later phase.

**Phase 2: Competitor research**

- AI searches the web for real companies and returns 5 to 8 direct competitors, 3 to 5 indirect competitors, and the main substitute (what people do today instead).
- Each competitor card: name, website, logo, founded, HQ, funding or public status, price points, core positioning, main channels, ad style, review themes (what customers love and hate), strengths and weaknesses. Every fact carries a source link and a confidence label.
- The user builds a positioning map by choosing two axes (for example, price vs. sustainability) and placing themselves on it.
- Decision: pick the one competitor to beat first and the gap to attack.
- Output: competitor battlecard.

**Phase 3: Customer discovery**

- AI generates 3 customer personas grounded in the competitor review data (real complaints become real pain points).
- The user runs simulated customer interviews by chatting with each persona. The app coaches interview technique: leading questions or pitching get flagged, and good questions unlock deeper answers.
- Decision: choose the ideal customer profile and write the problem statement.
- Output: personas, interview insights, validated problem statement.

### Act 2: Design

**Phase 4: Product and pricing**

- User defines the MVP and ranks features (must have, should have, later). The AI pushes back on scope creep.
- Pricing lesson covers cost plus, value based and competitor anchored pricing using the user's actual competitor prices.
- Unit economics builder: cost to make or serve one unit, price, gross margin, expected customer acquisition cost (from industry benchmarks), lifetime value, and payback period.
- Decision: final price and launch offer. Simulated personas react to the price.

**Phase 5: Financial model**

- A spreadsheet view with monthly year 1 and annual years 2 and 3: revenue, COGS, gross profit, operating costs, headcount, marketing spend, net income, cash and runway.
- Every input lives in an assumptions panel with a note on where it came from. Sliders show how sensitive the plan is to price, conversion and CAC.
- Decision: how much money the venture needs and what it pays for.
- Output: 3 year financial model (exports to XLSX).

**Phase 6: Brand identity**

- AI proposes 3 brand directions, each with name options, positioning statement, tagline, voice rules, color palette and type.
- Name check: flags names that collide with existing brands found by web search, plus domain availability as a reminder to check.
- Logo concepts through Higgsfield image generation.
- Decision: pick a direction and refine it. This brand kit feeds every ad and the deck.

### Act 3: Launch

**Phase 7: Ad studio**

- Lesson on ad formats and hooks, with the competitors' ad angles from phase 2 as examples to differentiate against.
- AI writes ad concepts: hook, script, visual direction, call to action, for 3 formats: a vertical UGC style video (9:16), a product hero image (1:1), and a cinematic brand spot (16:9).
- The user approves concepts, then Higgsfield generates the finished assets using the product photos and brand kit.
- Rule: ads never use a competitor's name, logo or likeness.
- Output: at least 3 finished ads plus copy variants for each platform.

**Phase 8: Go to market simulation**

- User chooses launch channels (paid social, search, influencers, retail, wholesale, Amazon, events, direct sales, PR) and splits a marketing budget across them.
- The sim runs 12 simulated weeks. Each week shows impressions, clicks, signups or sales, CAC and cash, driven by industry benchmarks, the user's choices, ad quality scores and random market events.
- Mid sim decisions: double down, cut a channel, change price, respond to an event.
- Output: go to market plan plus the simulated launch results as "early traction" for the deck (clearly labeled as simulated).

**Phase 9: Business plan**

- The app assembles a full business plan from the venture state: executive summary, company, problem, solution, market, competition, customers, marketing and sales, operations, team, financials, risks and milestones.
- The user edits section by section; the AI flags weak or contradictory sections.
- Output: business plan (DOCX and PDF).

### Act 4: Raise

**Phase 10: Fundraising plan**

- Lesson on funding paths: bootstrapping, friends and family, angels, pre seed and seed VC, crowdfunding, grants, small business loans. Which fit this archetype and why.
- AI researches real investor types active in the industry (funds and angel groups with public portfolios) as a learning list. Live conversations happen only with fictional investor personas, never impersonations of real people.
- Cap table and SAFE simulator: raise amount, valuation cap, dilution, what founders keep.
- Decision: the raise amount, instrument and target investor profile.

**Phase 11: Pitch deck and rehearsal**

- The app generates a 12 slide deck: title, problem, solution, product, market, business model, traction, competition, go to market, team, financials, the ask.
- The user edits slides, then rehearses: types or records the pitch, and a panel of 3 investor personas (skeptic, operator, market expert) asks follow up questions and scores the answers.
- Output: final pitch deck (PPTX and PDF) plus a list of tough questions with suggested answers.

**Phase 12: Outcome report**

- Simulated demo day: each investor persona says whether it would take a meeting, invest, or pass, and why.
- Final readiness scorecard across 6 dimensions, a before and after comparison, the top 5 fixes, and the full export bundle.

## Simulation engine

The engine is deterministic code wrapped around AI: math and rules decide outcomes, and Claude writes the explanations, personas and drafts. This keeps results consistent, testable and cheap.

### Venture state

One typed object per venture, validated with a schema (Zod) and saved as a snapshot after every phase. Top level fields:

| Field | Holds |
| --- | --- |
| idea | Product brief, photos, founder background, budget |
| industry | Sector, NAICS code, archetype, market size with sources |
| competitors | Competitor cards, positioning map, chosen rival and gap |
| customers | Personas, interview log, ideal customer profile, problem statement |
| product | MVP scope, features, price, unit economics |
| financials | Assumptions, monthly and annual projections, funding need |
| brand | Name, positioning, tagline, voice, palette, logo assets |
| ads | Concepts, copy, Higgsfield job ids, finished asset links |
| gtm | Channels, budget split, weekly sim results, events hit |
| fundraising | Path, raise amount, instrument, cap table, investor list |
| deliverables | Plan sections, deck slides, export links, version numbers |
| resources | Cash, runway months, simulated week, reputation, morale |
| scores | Phase scores, dimension scores, feedback history |

### Resources the user manages

- **Cash:** starts at the user's stated budget (or a default per archetype). Spending on ads, inventory and hires draws it down.
- **Runway:** months of cash left at the current burn. Zero runway in Hardcore mode ends the venture.
- **Time:** simulated weeks. Some choices are faster but costlier (for example, an agency vs. doing it yourself).
- **Reputation:** rises with good reviews and press events, falls with stockouts or bad launches; it modifies conversion rates.
- **Equity:** founder ownership, changed only in the fundraising phase.

### Market events

Each archetype has an event deck of 20 to 40 cards. The sim draws events with weights based on the user's choices (for example, ordering a large first inventory batch raises the odds of a cash crunch card). Examples: a competitor cuts prices 20%, a supplier delay pushes launch two weeks, a creator video goes viral, a platform raises ad costs, a retailer asks for a wholesale deal. Each event asks for a response and has rule based effects on the state.

### Benchmarks

Conversion rates, CPMs, click rates, CAC ranges and margins come from a benchmark table per archetype and channel. Version 1 ships with a hand curated table with sources noted; the AI can refresh ranges by research, but the engine always uses the stored table so runs are reproducible. A seeded random factor (plus or minus a set range) keeps runs from feeling scripted.

### AI personas

| Persona | Role | Behavior rules |
| --- | --- | --- |
| Mentor | Guides every phase, explains lessons, answers questions | Encouraging but honest; never does the user's thinking in Guided mode |
| Customers (3 per venture) | Interview subjects and price testers | Grounded in competitor review data; answer only what is asked; no pitching back |
| Skeptic investor | Pitch panel | Attacks market size, competition and defensibility |
| Operator investor | Pitch panel | Attacks unit economics, CAC, execution plan |
| Market expert investor | Pitch panel | Attacks timing, trends, why now |

All personas are fictional. They can reference real companies as competitors or comparables, but never speak as a real person or firm.

### Scoring

Each phase scores 0 to 100 against a rubric, and phases roll up into 6 readiness dimensions shown on the final scorecard:

1. **Customer clarity:** a specific customer, a real pain, evidence from interviews.
2. **Competitive edge:** a clear gap vs. named competitors and a reason it is defensible.
3. **Unit economics:** margin, CAC and payback that work at the stated price.
4. **Go to market:** channels that fit the customer, budget that matches the plan.
5. **Fundraising readiness:** a raise sized to milestones, sensible terms.
6. **Narrative:** a deck and pitch that are clear, consistent and answer the hard questions.

Rubrics are stored as structured criteria; Claude grades free text answers against them and must quote the part of the answer each point is based on. Numeric checks (margin above zero, runway covering the plan) are scored by code, not AI.

## Deliverables

Every deliverable is built from the venture state, so editing a decision earlier can regenerate everything downstream.

| Deliverable | Built in phase | Contents | Export formats |
| --- | --- | --- | --- |
| Product brief | 0 | One page summary of the idea | PDF |
| Market sizing sheet | 1 | TAM, SAM, SOM with sources and assumptions | PDF, XLSX |
| Competitor battlecard | 2 | Competitor cards, positioning map, gap analysis, sources | PDF |
| Customer insights | 3 | Personas, interview highlights, problem statement | PDF |
| Unit economics and pricing | 4 | Price, COGS, margin, CAC, LTV, payback | XLSX |
| Financial model | 5 | Monthly year 1, annual years 2 and 3, assumptions tab | XLSX |
| Brand kit | 6 | Name, tagline, voice, palette, logo files | PDF, PNG, ZIP |
| Ads | 7 | 3 or more finished ads (video and image), copy per platform | MP4, PNG, TXT |
| Go to market plan | 8 | Channels, budget, timeline, simulated launch results | PDF |
| Business plan | 9 | Full written plan, 15 to 25 pages | DOCX, PDF |
| Pitch deck | 11 | 12 slides in the user's brand kit, speaker notes | PPTX, PDF |
| Investor Q&A prep | 11 | Hardest questions with suggested answers | PDF |
| Outcome report | 12 | Scorecard, demo day result, top 5 fixes | PDF |

**Export bundle:** one ZIP with everything above, plus a shareable read only link to the venture's "data room" page.

**Honesty labels:** anything simulated (traction numbers, investor reactions) is labeled "simulated" in every export, so a user never accidentally pitches fake traction to a real investor. The deck generator puts simulated results on a separate "plan" slide or replaces them with targets.

## AI and integrations

The website calls the Claude API and the Higgsfield API directly from its own server. The Higgsfield connector inside Claude chat is great for prototyping ad prompts by hand, but a public website needs the Higgsfield API with its own key.

### Claude API

- **Research:** the Messages API with the server side web search tool (and web fetch for reading full pages) powers industry placement, market sizing and competitor research. Search results come back with source URLs, which the app stores beside every fact. [Web search tool docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool)
- **Structured output:** every AI call that changes the venture state returns JSON that matches a schema; the server validates it before saving. No free text is ever parsed with guesswork.
- **Model routing:** a large model (Opus) for research synthesis, the business plan and investor panels; a mid model (Sonnet) for mentor chat, customer interviews and drafts; a small model (Haiku) for classification, grading checks and short replies. Exact model ids live in one config file.
- **Prompt caching:** the venture state and persona instructions go in a cached prefix, since they repeat across many turns.
- **Streaming:** mentor and persona replies stream to the UI.

### Higgsfield API (ads and visuals)

- The Higgsfield API is a self serve developer API with pay as you go billing in US dollars, separate from a higgsfield.ai subscription. It reaches more than 50 image and video models. [Higgsfield API overview](https://higgsfield.ai/blog/higgsfield-api)
- Calls go to api.higgsfield.ai with a key id and secret from console.higgsfield.ai; generations are submitted, then their status is polled by request id. [Generating video from the API](https://higgsfield.ai/blog/generate-ai-videos-higgsfield-api)
- Flow in LaunchLab: Claude writes the ad concept and model prompt, the user approves, a background job submits to Higgsfield, polls until done, copies the finished file into LaunchLab storage, and shows it in the Ad studio.
- Uses: logo and brand imagery (phase 6), product hero images, UGC style vertical videos and cinematic spots (phase 7), deck imagery (phase 11).
- To confirm in the Higgsfield console before building: which specific ad or marketing presets (like the Marketing Studio features in the app) are exposed through the API vs. only in the app and the Claude connector.

### Pitch deck generation

- Version 1: the server builds the deck as a PPTX file from a slide template in the user's brand kit (using a library such as pptxgenjs), then converts it to PDF. Claude writes slide content and speaker notes as structured JSON.
- Option later: Gamma, which is already connected to your Claude account, for more designed decks if its API supports the needed flow.

### Cost controls

- Each venture gets a generation budget: a fixed number of ad generations and regenerations per plan tier.
- Competitor research is cached per industry and product query for 7 days and reused across users where the query matches.
- Video generation runs only after the user approves a concept and sees a cost estimate in credits.
- Every AI and Higgsfield call is logged with tokens, dollars and venture id, so cost per completed venture is tracked from day one.

## Technical architecture

A single Next.js app with a Postgres database and a background job runner covers version 1; nothing needs separate services yet.

### Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js (App Router) with TypeScript | One codebase for UI and server routes, deploys easily |
| UI | Tailwind CSS and shadcn/ui, Recharts for charts | Fast to build, clean defaults |
| Database, auth, storage | Supabase (Postgres, Auth, Storage) | Accounts, data and file storage in one place |
| ORM and validation | Drizzle ORM and Zod | Typed queries; the same Zod schemas validate AI output |
| Background jobs | Inngest or Trigger.dev | Long research calls and video generation run outside the request |
| AI | Anthropic TypeScript SDK | Claude API with web search and streaming |
| Ads and visuals | Higgsfield API over HTTPS | Image and video generation |
| Documents | pptxgenjs (deck), docx (plan), ExcelJS (model), a PDF converter | Real downloadable files |
| Payments | Stripe | Credits and subscriptions |
| Hosting | Vercel | Matches Next.js |

### Core data model

| Table | Key columns |
| --- | --- |
| users | id, email, plan, credits, created\_at |
| ventures | id, user\_id, name, archetype, mode, current\_phase, status |
| venture\_snapshots | id, venture\_id, phase, state (JSON), created\_at |
| decisions | id, venture\_id, phase, choice, rationale, effects (JSON) |
| competitors | id, venture\_id, name, website, data (JSON), confidence |
| sources | id, venture\_id, url, title, retrieved\_at, used\_for |
| messages | id, venture\_id, persona, role, content, phase |
| artifacts | id, venture\_id, type, version, file\_url, stale (bool) |
| generation\_jobs | id, venture\_id, provider, model, request\_id, status, cost\_usd, output\_url |
| scores | id, venture\_id, phase, dimension, score, evidence |
| events | id, venture\_id, week, card\_id, response, effects (JSON) |
| benchmarks | archetype, channel, metric, low, mid, high, source |
| usage\_log | id, venture\_id, provider, tokens\_in, tokens\_out, cost\_usd |

### Server routes

| Route | Does |
| --- | --- |
| POST /api/ventures | Create a venture from the intake form |
| GET /api/ventures/\[id\] | Load venture state and progress |
| POST /api/ventures/\[id\]/phases/\[phase\]/start | Run the phase's AI prep (research, drafts) as a job |
| POST /api/ventures/\[id\]/decisions | Apply a decision; engine updates the state |
| POST /api/ventures/\[id\]/chat | Streamed chat with the mentor or a persona |
| POST /api/ventures/\[id\]/sim/advance | Advance the GTM sim one week |
| POST /api/ventures/\[id\]/ads | Start Higgsfield generation for approved concepts |
| GET /api/jobs/\[id\] | Job status for the UI to poll |
| POST /api/ventures/\[id\]/exports | Build a deliverable or the full ZIP |
| POST /api/webhooks/stripe | Payments |

### Code organization

- /app for pages and routes
- /lib/engine for the simulation (pure functions: state in, decision in, new state out; fully unit tested)
- /lib/ai for prompts, schemas and model routing (one file per phase)
- /lib/integrations for Higgsfield, Stripe, storage
- /lib/exports for deck, plan, model and PDF builders
- /content for lessons, rubrics, event decks and benchmark tables as versioned JSON or Markdown

## UX and screens

The app should feel like a game dashboard for a real company: always clear what phase you are in, what you have built, and what your resources are.

**Main venture layout (three columns):**

- **Left rail:** the 13 phases grouped by act, with status (locked, active, done, out of date) and score.
- **Center workspace:** the current phase's Learn, Decide, Build and React steps as tabs or a stepper.
- **Right panel:** the mentor chat, plus a resource bar at the top (cash, runway, simulated week, reputation).

**Screens:**

| Screen | What it shows |
| --- | --- |
| Landing page | One input box: "Describe your product idea." Example ideas, a sample finished deck, pricing |
| Intake wizard | The phase 0 form and the AI's clarifying questions |
| Venture dashboard | The three column layout above, home base for every phase |
| Industry view | Classification, market sizing cards with sources, beachhead picker |
| Competitor board | Competitor cards in a grid, a draggable positioning map, the battlecard |
| Interview room | Chat with each customer persona, with live interview coaching |
| Pricing and unit economics | Calculator with sliders and persona reactions to price |
| Financial model | Spreadsheet style grid, assumptions panel, runway chart |
| Brand studio | Three directions side by side, palette and logo picker |
| Ad studio | Concept cards, approval, generation progress, finished ads in mockups of each platform |
| Launch sim | Week by week dashboard, channel results, event cards to respond to |
| Plan editor | Business plan sections with inline AI suggestions and flags |
| Investor room | Fundraising lesson, cap table simulator, investor learning list |
| Pitch rehearsal | Slide viewer, pitch input (text or voice), panel questions and scores |
| Outcome report | Scorecard, demo day result, fixes, export bundle |
| My ventures | All ventures, progress, duplicate a venture to try another path |

**Feel:** progress should feel earned. Show a short animation when a deliverable is completed, a visible "package" that fills up as phases finish, and the readiness score moving. Keep lessons short, plain and specific to the user's product.

## Monetization, risks and roadmap

### Monetization

- **Free:** phases 0 to 3 (idea, industry, competitors, customers). The competitor research is the hook.
- **Per venture:** a one time price unlocks the full simulation and exports, with a set number of ad generations included.
- **Pro subscription:** unlimited ventures, more ad generations, Hardcore mode, priority generation.
- **Credit packs:** extra ad and video generations, priced above Higgsfield cost.
- **Education licenses (later):** seats for a class or accelerator cohort with an instructor dashboard.

Prices get set after measuring real cost per completed venture in the beta.

### Risks and how the product handles them

| Risk | Mitigation |
| --- | --- |
| AI invents competitor facts | Every fact needs a source URL or is shown as "unverified"; weekly checks on a sample of cards |
| Using real brand names and logos | Brands appear only in research and comparison views, as factual references; ads and decks never use competitor logos, names or likeness |
| Users pitch simulated traction as real | "Simulated" labels on every export; deck uses targets, not fake results |
| Video costs eat the margin | Generation budgets, approval before generating, cost estimate shown first |
| Advice taken as professional advice | Clear notice that LaunchLab is an educational simulation, not legal, financial or investment advice |
| Users worry their idea gets stolen | Private by default, clear privacy policy, no use of ideas for training, delete venture anytime |
| Slow AI steps feel broken | Background jobs with visible progress, results stream in as they arrive |

### Build roadmap

1. **Milestone 0, foundation:** Next.js app, auth, database, venture state schema, phase framework (Learn, Decide, Build, React) with one dummy phase working end to end.
2. **Milestone 1, the hook:** phases 0 to 2 with real Claude web search research, competitor cards with sources, positioning map.
3. **Milestone 2, the core business:** phases 3 to 5: personas and interviews, pricing and unit economics, the financial model with XLSX export.
4. **Milestone 3, the documents:** phase 9 business plan and phase 11 deck generation with DOCX, PPTX and PDF export.
5. **Milestone 4, the ads:** phase 6 brand kit and phase 7 ad studio on the Higgsfield API with background jobs and cost tracking.
6. **Milestone 5, the simulation:** phase 8 launch sim with benchmarks and event decks, phase 10 fundraising, phase 11 rehearsal panel, phase 12 outcome report.
7. **Milestone 6, launch ready:** Stripe, landing page, onboarding, analytics, a beta with 20 to 50 founders and students.

Milestones 1 to 3 alone are a usable product: idea in, competitors and a deck out.

## Open questions

- [ ] Final product name and domain (LaunchLab is a placeholder).
- [ ] Which Higgsfield models and ad presets are available through the API, and the real cost per finished ad.
- [ ] Gamma API for decks in version 1, or the built in PPTX generator only?
- [ ] Which 3 to 5 business archetypes ship first (suggest DTC consumer product, SaaS, mobile app, local service, food and beverage).
- [ ] Is voice pitch rehearsal (speech to text) in version 1 or later?
- [ ] Free tier limits and launch pricing, after measuring cost per venture.
- [ ] Where benchmark data comes from and how often it is refreshed.
- [ ] First beta group: which classes, clubs or accelerators to recruit from.

## Sources

- [Claude API web search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool)
- [Higgsfield API overview](https://higgsfield.ai/blog/higgsfield-api)
- [How to generate AI videos from the Higgsfield API](https://higgsfield.ai/blog/generate-ai-videos-higgsfield-api)
