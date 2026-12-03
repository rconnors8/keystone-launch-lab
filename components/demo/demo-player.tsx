"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type TouchEvent } from "react";

/**
 * Investor walkthrough: an autoplaying, scripted run through Keystone Launch Lab for screen
 * recording. Every value here is sample data for a fictional venture; nothing calls the AI or the
 * database, so a run costs nothing. User facing copy: no hyphens or em dashes.
 */

type Scene = {
  chapter: string;
  title: string;
  /** Narration shown as a caption; read it aloud in the video. */
  caption: string;
  seconds: number;
  render: (p: number) => ReactNode;
};

/** Fades and lifts an element in once scene progress passes `at` (0 to 1). */
function Reveal({ p, at, children, className = "" }: { p: number; at: number; children: ReactNode; className?: string }) {
  const on = p >= at;
  return (
    <div
      className={`transition-all duration-700 ease-[cubic-bezier(0.2,0.7,0.2,1)] ${on ? "translate-y-0 opacity-100 blur-0" : "translate-y-4 opacity-0 blur-sm"} ${className}`}
    >
      {children}
    </div>
  );
}

/** Types text out over the window [from, to] of scene progress. */
function Typed({ p, from, to, text }: { p: number; from: number; to: number; text: string }) {
  const f = Math.min(1, Math.max(0, (p - from) / (to - from)));
  const n = Math.round(text.length * f);
  return (
    <span>
      {text.slice(0, n)}
      {f < 1 && f > 0 ? <span className="text-primary animate-pulse">▍</span> : null}
    </span>
  );
}

const ramp = (p: number, from: number, to: number) => Math.min(1, Math.max(0, (p - from) / (to - from)));

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-card/80 rounded-md border p-4 shadow-[inset_0_1px_0_oklch(1_0_0/6%)] backdrop-blur-sm sm:p-5 ${className}`}>{children}</div>;
}

function Chip({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "good" | "warn" | "primary" }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    good: "bg-[color:var(--success)]/15 text-[color:var(--success)]",
    warn: "bg-[color:var(--warning)]/15 text-[color:var(--warning)]",
    primary: "bg-primary/10 text-primary",
  };
  return <span className={`inline-flex items-center rounded-sm px-2 py-0.5 font-mono text-[10px] tracking-[0.1em] uppercase sm:text-[11px] ${tones[tone]}`}>{children}</span>;
}

function SampleTag() {
  return (
    <span className="text-muted-foreground mb-2 block font-mono text-[10px] tracking-[0.12em] uppercase sm:absolute sm:top-3 sm:right-4 sm:mb-0">
      Fictional example · sample data
    </span>
  );
}

const PHASES = [
  ["Understand", ["Idea intake", "Industry placement", "Competitor research", "Customer discovery"]],
  ["Design", ["Product and pricing", "Financial model", "Brand identity"]],
  ["Launch", ["Ad studio", "Go to market sim", "Business plan"]],
  ["Raise", ["Fundraising plan", "Pitch deck and rehearsal", "Outcome report"]],
] as const;

function PhaseRail({ active, live = 3 }: { active: number; live?: number }) {
  let i = 0;
  return (
    <div className="flex flex-wrap gap-4">
      {PHASES.map(([act, titles]) => (
        <div key={act} className="min-w-0">
          <div className="text-muted-foreground mb-1 text-[11px] font-semibold tracking-wide uppercase">{act}</div>
          <div className="flex gap-1">
            {titles.map((t) => {
              const id = i++;
              const state = id < active ? "done" : id === active ? "active" : "locked";
              return (
                <div
                  key={t}
                  title={t}
                  className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold transition-colors duration-500 ${
                    state === "done"
                      ? "bg-[color:var(--success)]/20 text-[color:var(--success)]"
                      : state === "active"
                        ? "bg-primary text-primary-foreground ring-primary/30 shadow-[0_0_18px_var(--primary)] ring-4"
                        : id < live
                          ? "bg-muted text-foreground"
                          : "bg-muted text-muted-foreground/60"
                  }`}
                >
                  {id}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Resources({ cash = "$10,000", reputation = 50, morale = 70 }: { cash?: string; reputation?: number; morale?: number }) {
  const items: [string, string][] = [
    ["Cash", cash],
    ["Runway", "Unlimited"],
    ["Reputation", `${reputation} of 100`],
    ["Morale", `${morale} of 100`],
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {items.map(([k, v]) => (
        <div key={k} className="bg-muted/60 rounded-md px-3 py-2">
          <div className="text-muted-foreground text-[11px]">{k}</div>
          <div className="text-sm font-semibold">{v}</div>
        </div>
      ))}
      <div className="text-muted-foreground col-span-2 text-[11px]">All resources are simulated.</div>
    </div>
  );
}

const IDEA = "A reusable tag for meal prep containers that shows how many days food has left and pings your phone before it spoils.";

const SCENES: Scene[] = [
  {
    chapter: "Intro",
    title: "Keystone Launch Lab",
    caption: "Most first time founders never get past the idea. Keystone Launch Lab walks them from idea to investor ready company.",
    seconds: 7,
    render: (p) => (
      <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
        <Reveal p={p} at={0}>
          <div className="text-primary font-mono text-xs tracking-[0.3em] uppercase sm:text-sm">Keystone Launch Lab</div>
        </Reveal>
        <Reveal p={p} at={0.1}>
          <h1 className="max-w-4xl text-4xl font-medium tracking-tight sm:text-6xl">Turn an idea into a <span className="text-shimmer">pitch ready company.</span></h1>
        </Reveal>
        <Reveal p={p} at={0.35}>
          <p className="text-muted-foreground max-w-2xl text-base sm:text-xl">
            A realistic startup simulation that researches real competitors, scores every decision, and hands the
            best ideas to the investors most likely to back them.
          </p>
        </Reveal>
      </div>
    ),
  },
  {
    chapter: "Intro",
    title: "Three sides, one problem",
    caption: "Founders lack a playbook. Investors drown in unvetted pitches. Customers never see the good ideas that die early.",
    seconds: 9,
    render: (p) => (
      <div className="flex h-full flex-col justify-center gap-8">
        <Reveal p={p} at={0}>
          <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">The problem has three sides</h2>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["Founders", "Great ideas, no playbook. No idea how to size a market, price a product or talk to investors."],
            ["Investors", "Thousands of cold pitches, most unresearched. Finding the few that fit their thesis is slow and costly."],
            ["Customers", "Useful products never reach them because the founder gave up before launch."],
          ].map(([h, b], i) => (
            <Reveal key={h} p={p} at={0.15 + i * 0.18}>
              <Panel className="h-full">
                <div className="text-primary mb-2 text-lg font-semibold">{h}</div>
                <p className="text-muted-foreground">{b}</p>
              </Panel>
            </Reveal>
          ))}
        </div>
      </div>
    ),
  },
  {
    chapter: "How it works",
    title: "13 phases, 4 acts",
    caption: "Every venture runs 13 phases in four acts. Each phase follows the same loop: learn, decide, build, react.",
    seconds: 8,
    render: (p) => (
      <div className="flex h-full flex-col justify-center gap-8">
        <Reveal p={p} at={0}>
          <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">A guided path from idea to demo day</h2>
        </Reveal>
        <Reveal p={p} at={0.15}>
          <Panel>
            <PhaseRail active={Math.min(12, Math.floor(ramp(p, 0.2, 0.75) * 13))} live={13} />
          </Panel>
        </Reveal>
        <div className="grid grid-cols-4 gap-3">
          {["Learn", "Decide", "Build", "React"].map((s, i) => (
            <Reveal key={s} p={p} at={0.45 + i * 0.1}>
              <div className={`rounded-md border px-2 py-3 text-center font-mono text-[11px] tracking-[0.12em] uppercase transition-colors duration-500 sm:px-4 sm:text-sm ${Math.floor(ramp(p, 0.5, 0.95) * 4) === i ? "border-primary bg-primary/15 text-primary shadow-[0_0_20px_-4px_var(--primary)]" : "bg-accent text-accent-foreground"}`}>{s}</div>
            </Reveal>
          ))}
        </div>
        <Reveal p={p} at={0.85}>
          <p className="text-muted-foreground text-center">Code decides the numbers and scores. AI writes the research, drafts and coaching.</p>
        </Reveal>
      </div>
    ),
  },
  {
    chapter: "Live demo",
    title: "Phase 0: Idea intake",
    caption: "A founder types an idea. The mentor asks sharp clarifying questions, then writes a one page product brief.",
    seconds: 10,
    render: (p) => (
      <div className="grid h-full items-center gap-6 md:grid-cols-[1fr_280px]">
        <Panel className="relative">
          <SampleTag />
          <div className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">Phase 0 · Idea intake</div>
          <div className="mb-4 text-2xl font-semibold">Sprout Tag</div>
          <div className="text-muted-foreground text-xs">Your idea in one sentence</div>
          <div className="bg-muted/50 mt-1 min-h-16 rounded-md border p-3 text-base sm:text-lg">
            <Typed p={p} from={0.02} to={0.3} text={IDEA} />
          </div>
          <Reveal p={p} at={0.35} className="mt-4">
            <div className="text-muted-foreground mb-2 text-xs font-semibold uppercase">Mentor asks</div>
            <ul className="space-y-2 text-sm">
              <li className="bg-accent/60 rounded-md px-3 py-2">Who buys first: students, busy parents, or gym meal preppers?</li>
              <li className="bg-accent/60 rounded-md px-3 py-2">Does the tag sense spoilage, or count days from when you set it?</li>
              <li className="bg-accent/60 rounded-md px-3 py-2">What would a pack of six need to cost for you to buy it without thinking?</li>
            </ul>
          </Reveal>
          <Reveal p={p} at={0.68} className="mt-4">
            <div className="rounded-md border border-dashed p-3 text-sm">
              <span className="font-semibold">Product brief ready.</span> Buyer: college students who meal prep on Sundays. Price to test: $19 for six tags.
            </div>
          </Reveal>
        </Panel>
        <Reveal p={p} at={0.1}>
          <Resources />
        </Reveal>
      </div>
    ),
  },
  {
    chapter: "Live demo",
    title: "Phase 1: Industry placement",
    caption: "Claude searches the live web to place the idea in an industry and size the market. Every number carries a source link, or is labeled unverified.",
    seconds: 10,
    render: (p) => {
      const rows: [string, string, number, "good" | "warn"][] = [
        ["TAM", "$4.1B kitchen storage", 1, "good"],
        ["SAM", "$620M reusable labels and food tech", 0.45, "good"],
        ["SOM", "$9M students in 40 campus towns", 0.12, "warn"],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-5">
          <Panel className="relative">
            <SampleTag />
            <div className="text-muted-foreground mb-1 text-xs font-semibold tracking-wide uppercase">Phase 1 · Industry placement</div>
            <Reveal p={p} at={0.05} className="mb-5 flex flex-wrap gap-2">
              <Chip tone="primary">Consumer product sold online</Chip>
              <Chip>Housewares</Chip>
              <Chip>Food storage</Chip>
            </Reveal>
            <div className="space-y-4">
              {rows.map(([k, label, w, tone], i) => (
                <Reveal key={k} p={p} at={0.2 + i * 0.12}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>
                      <span className="font-semibold">{k}</span> <span className="text-muted-foreground">{label}</span>
                    </span>
                    <Chip tone={tone}>{tone === "good" ? "Sourced: 2 links" : "Unverified: founder estimate"}</Chip>
                  </div>
                  <div className="bg-muted h-3 overflow-hidden rounded-full">
                    <div className="bg-primary h-full rounded-full shadow-[0_0_12px_var(--primary)] transition-all duration-1000" style={{ width: `${w * ramp(p, 0.25 + i * 0.12, 0.5 + i * 0.12) * 100}%` }} />
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal p={p} at={0.7} className="mt-5 rounded-md border border-dashed p-3 text-sm">
              <span className="font-semibold">Bottom up check, computed in code:</span> $19 price × 48,000 reachable students = $912,000 first year potential.
            </Reveal>
          </Panel>
        </div>
      );
    },
  },
  {
    chapter: "Live demo",
    title: "Phase 2: Competitor research",
    caption: "It finds the real competitors, maps where each one sits, and helps the founder pick the gap to attack.",
    seconds: 11,
    render: (p) => {
      const rivals: [string, string, number, number][] = [
        ["FreshLid", "Smart container lids", 80, 74],
        ["Keepr Labels", "Printable date labels", 26, 22],
        ["PantryPing", "Expiry tracking app, manual entry", 18, 40],
        ["Tape and marker", "The substitute", 14, 10],
      ];
      const me = ramp(p, 0.55, 0.8);
      return (
        <div className="grid h-full items-center gap-6 md:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            {rivals.map(([n, d], i) => (
              <Reveal key={n} p={p} at={0.05 + i * 0.1}>
                <Panel className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-semibold">{n}</div>
                    <div className="text-muted-foreground text-sm">{d}</div>
                  </div>
                  <Chip tone={i === 3 ? "muted" : "good"}>{i === 3 ? "Substitute" : "3 sourced facts"}</Chip>
                </Panel>
              </Reveal>
            ))}
          </div>
          <Reveal p={p} at={0.3}>
            <Panel className="relative">
              <SampleTag />
              <div className="text-muted-foreground mb-2 text-xs font-semibold uppercase">Positioning map</div>
              <div className="grid-bg-static bg-muted/30 relative aspect-square rounded-md border">
                <div className="text-muted-foreground absolute bottom-1 left-1/2 -translate-x-1/2 text-[11px]">Price →</div>
                <div className="text-muted-foreground absolute top-1/2 left-1 -translate-y-1/2 -rotate-90 text-[11px]">Effortless →</div>
                {rivals.map(([n, , x, y]) => (
                  <div key={n} className="absolute flex -translate-x-1/2 translate-y-1/2 flex-col items-center" style={{ left: `${x}%`, bottom: `${y}%` }}>
                    <div className="bg-muted-foreground/80 h-3 w-3 rounded-full" />
                    <div className="text-muted-foreground mt-1 text-[11px] whitespace-nowrap">{n}</div>
                  </div>
                ))}
                <div
                  className="absolute flex -translate-x-1/2 translate-y-1/2 flex-col items-center transition-all duration-700"
                  style={{ left: `${50 - 16 * me}%`, bottom: `${50 + 28 * me}%`, opacity: p > 0.5 ? 1 : 0 }}
                >
                  <div className="bg-primary ring-primary/30 ping-dot h-4 w-4 rounded-full shadow-[0_0_16px_var(--primary)] ring-4" />
                  <div className="text-primary mt-1 text-xs font-semibold whitespace-nowrap">Sprout Tag</div>
                </div>
              </div>
              <Reveal p={p} at={0.82} className="mt-3 text-sm">
                <span className="font-semibold">Gap chosen:</span> automatic reminders at a label price, with no new containers and no typing.
              </Reveal>
            </Panel>
          </Reveal>
        </div>
      );
    },
  },
  {
    chapter: "Live demo",
    title: "A mentor that knows the rules",
    caption: "The mentor coaches every step and explains exactly how the simulation scores the founder, using their live numbers.",
    seconds: 10,
    render: (p) => (
      <div className="mx-auto flex h-full max-w-3xl flex-col justify-center gap-4">
        <Reveal p={p} at={0.02} className="self-end">
          <div className="bg-primary text-primary-foreground rounded-lg rounded-br-sm px-4 py-3">How is my score worked out?</div>
        </Reveal>
        <Reveal p={p} at={0.15}>
          <div className="bg-card rounded-lg rounded-bl-sm border px-4 py-3 leading-relaxed">
            <Typed
              p={p}
              from={0.18}
              to={0.75}
              text="Each phase scores 0 to 100: the points of the checks you pass over the total available. The checks are rules in code, not AI opinions. Competitor research: 80 of 100. To gain 20 points, map at least five direct competitors; you have four."
            />
          </div>
        </Reveal>
        <Reveal p={p} at={0.8} className="flex justify-center gap-2">
          <Chip tone="primary">Guided</Chip>
          <Chip>Sprint</Chip>
          <Chip>Hardcore</Chip>
        </Reveal>
      </div>
    ),
  },
  {
    chapter: "Live demo",
    title: "Scores that mean something",
    caption: "Phase scores roll up into a readiness scorecard across six dimensions investors care about.",
    seconds: 9,
    render: (p) => {
      const dims: [string, number][] = [
        ["Customer clarity", 86],
        ["Competitive edge", 81],
        ["Unit economics", 74],
        ["Go to market", 69],
        ["Fundraising readiness", 77],
        ["Narrative", 88],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-6">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">Readiness scorecard</h2>
          </Reveal>
          <Panel className="relative space-y-4">
            <SampleTag />
            {dims.map(([d, v], i) => (
              <div key={d}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{d}</span>
                  <span className="font-semibold tabular-nums">{Math.round(v * ramp(p, 0.1 + i * 0.06, 0.45 + i * 0.06))}</span>
                </div>
                <div className="bg-muted h-2.5 rounded-full">
                  <div className="h-full rounded-full bg-[color:var(--success)] shadow-[0_0_10px_var(--success)]" style={{ width: `${v * ramp(p, 0.1 + i * 0.06, 0.45 + i * 0.06)}%` }} />
                </div>
              </div>
            ))}
            <Reveal p={p} at={0.8} className="text-center text-lg font-semibold">
              Overall readiness: <span className="text-primary">79</span> of 100
            </Reveal>
          </Panel>
        </div>
      );
    },
  },
  {
    chapter: "The full run",
    title: "From research to a real pitch",
    caption: "The founder leaves with real deliverables: a business plan, a pitch deck, a financial model, finished ads and a battlecard.",
    seconds: 9,
    render: (p) => {
      const items = [
        ["Product brief", "PDF"],
        ["Competitor battlecard", "PDF"],
        ["Financial model", "XLSX"],
        ["Brand kit", "PNG, PDF"],
        ["Finished ads", "MP4, PNG"],
        ["Go to market plan", "PDF"],
        ["Business plan", "DOCX, PDF"],
        ["12 slide pitch deck", "PPTX, PDF"],
        ["Outcome report", "PDF"],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-6">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">The founder walks away with a company in a box</h2>
          </Reveal>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
            {items.map(([n, f], i) => (
              <Reveal key={n} p={p} at={0.1 + i * 0.07}>
                <Panel className="flex items-center justify-between py-3">
                  <span className="font-medium">{n}</span>
                  <Chip>{f}</Chip>
                </Panel>
              </Reveal>
            ))}
          </div>
          <Reveal p={p} at={0.85}>
            <p className="text-muted-foreground text-center">Anything simulated is labeled simulated in every export, so no one pitches fake traction.</p>
          </Reveal>
        </div>
      );
    },
  },
  {
    chapter: "The marketplace",
    title: "Only the best ideas get through",
    caption: "The best ventures are filtered by readiness score and by novelty: our research checks that the product does not already exist.",
    seconds: 10,
    render: (p) => {
      const funnel: [string, string, number][] = [
        ["Ideas started", "1,000", 100],
        ["Finished the full run", "400", 70],
        ["Readiness 80 or higher", "120", 46],
        ["Novel: no existing product found", "40", 28],
        ["Matched to investors", "15", 16],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-6">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">A filter investors can trust</h2>
          </Reveal>
          <div className="space-y-2">
            {funnel.map(([label, n, w], i) => (
              <Reveal key={label} p={p} at={0.1 + i * 0.13} className="flex justify-center">
                <div
                  className={`flex w-full items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-sm sm:w-[var(--w)] sm:px-5 sm:py-3 sm:text-base ${i === funnel.length - 1 ? "bg-primary text-primary-foreground border-primary shadow-[0_0_40px_-8px_var(--primary)]" : "bg-accent/70 text-accent-foreground"}`}
                  style={{ "--w": `${Math.max(w, 40)}%` } as CSSProperties}
                >
                  <span className="font-medium">{label}</span>
                  <span className="font-semibold tabular-nums">{n}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal p={p} at={0.85}>
            <p className="text-muted-foreground text-center text-sm">Illustrative numbers. Real conversion rates will come from the beta.</p>
          </Reveal>
        </div>
      );
    },
  },
  {
    chapter: "The marketplace",
    title: "Matched to the right investors",
    caption: "Each qualified venture is matched to the investors most likely to back its type of company, by thesis, stage and check size.",
    seconds: 10,
    render: (p) => {
      const funds: [string, string, number][] = [
        ["Harbor Row Ventures", "Consumer hardware, pre seed, $250K checks", 94],
        ["Copperline Seed", "Food tech and sustainability, seed", 88],
        ["Northfield Angels", "Campus founders, $25K to $100K", 81],
      ];
      return (
        <div className="grid h-full items-center gap-6 md:grid-cols-[300px_1fr]">
          <Reveal p={p} at={0}>
            <Panel className="beam relative">
              <div className="text-muted-foreground text-xs font-semibold uppercase">Qualified venture</div>
              <div className="mt-1 text-2xl font-semibold">Sprout Tag</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip tone="good">Readiness 79</Chip>
                <Chip tone="good">Novel</Chip>
                <Chip>Consumer product</Chip>
              </div>
              <div className="text-muted-foreground mt-3 text-sm">Data room: plan, deck, model, battlecard, sources.</div>
            </Panel>
          </Reveal>
          <div className="space-y-3">
            {funds.map(([n, t, m], i) => (
              <Reveal key={n} p={p} at={0.2 + i * 0.15}>
                <Panel className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-semibold">
                      {n} <span className="text-muted-foreground text-xs font-normal">(fictional)</span>
                    </div>
                    <div className="text-muted-foreground text-sm">{t}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-primary text-2xl font-semibold tabular-nums">{Math.round(m * ramp(p, 0.25 + i * 0.15, 0.55 + i * 0.15))}%</div>
                    <div className="text-muted-foreground text-[11px]">thesis match</div>
                  </div>
                </Panel>
              </Reveal>
            ))}
            <Reveal p={p} at={0.8}>
              <div className="text-sm">
                Investors request an intro. The founder accepts. <span className="font-semibold">Warm, researched deal flow.</span>
              </div>
            </Reveal>
          </div>
        </div>
      );
    },
  },
  {
    chapter: "Business model",
    title: "Who pays, and why",
    caption: "Founders pay to run their idea through the simulation and reach our network. Investors pay for vetted deal flow that fits their thesis.",
    seconds: 12,
    render: (p) => {
      const cols: [string, string, string[]][] = [
        [
          "Founders pay",
          "For the simulation and the connections",
          ["Free first act to get hooked", "Paid full run per venture", "Investor showcase for qualified ventures"],
        ],
        [
          "Investors pay",
          "For vetted, thesis matched deal flow",
          ["Deal flow subscription per seat", "Fee per accepted intro", "Full data room on every company"],
        ],
        [
          "Customers win",
          "Good ideas finally reach them",
          ["Products validated before launch", "Founders who survive the first year", "More choice, sooner"],
        ],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-6">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">A two sided marketplace with a built in filter</h2>
          </Reveal>
          <div className="grid gap-5 md:grid-cols-3">
            {cols.map(([h, sub, bullets], i) => (
              <Reveal key={h} p={p} at={0.12 + i * 0.18}>
                <Panel className="h-full">
                  <div className={`text-lg font-semibold ${i === 2 ? "text-[color:var(--success)]" : "text-primary"}`}>{h}</div>
                  <div className="text-muted-foreground mb-3 text-sm">{sub}</div>
                  <ul className="space-y-2 text-sm">
                    {bullets.map((b) => (
                      <li key={b} className="flex gap-2">
                        <span className="text-primary">●</span>
                        {b}
                      </li>
                    ))}
                  </ul>
                </Panel>
              </Reveal>
            ))}
          </div>
          <Reveal p={p} at={0.8}>
            <p className="text-muted-foreground text-center text-sm">Proposed model. Pricing will be set after measuring cost per venture in the beta.</p>
          </Reveal>
        </div>
      );
    },
  },
  {
    chapter: "Business model",
    title: "The flywheel",
    caption: "More founders mean better ideas for investors. More investors mean better outcomes for founders. Every run makes the filter smarter.",
    seconds: 9,
    render: (p) => {
      const steps = ["More founders run ideas", "Better ventures surface", "More investors join", "More founders get funded"];
      return (
        <div className="flex h-full flex-col items-center justify-center gap-8">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">The flywheel</h2>
          </Reveal>
          <div className="relative grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-40 sm:gap-y-16">
            {steps.map((s, i) => {
              const order = [0, 1, 3, 2][i];
              return (
                <Reveal key={s} p={p} at={0.12 + order * 0.15}>
                  <div className="bg-accent/80 text-accent-foreground w-36 rounded-md border px-3 py-3 text-center text-sm font-medium backdrop-blur sm:w-60 sm:px-5 sm:py-4 sm:text-base">{s}</div>
                </Reveal>
              );
            })}
            <div
              className="border-primary/50 pointer-events-none absolute inset-0 m-auto h-24 w-24 rounded-full border-2 border-dashed shadow-[0_0_40px_-6px_var(--primary)]"
              style={{ transform: `rotate(${p * 360}deg)` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    chapter: "Where we are",
    title: "Built and next",
    caption: "Phases zero to two are live today with real web research. Next we build the core business phases, then documents, ads and the investor marketplace.",
    seconds: 11,
    render: (p) => {
      const rows: [string, string, "good" | "primary" | "muted"][] = [
        ["Live now", "Idea intake, industry placement and market sizing, competitor research with sourced facts, mentor, scoring", "good"],
        ["Next", "Customer interviews, pricing and unit economics, financial model", "primary"],
        ["Then", "Business plan and pitch deck exports, brand kit and ad studio", "muted"],
        ["Then", "Launch simulation, fundraising, investor panel and demo day", "muted"],
        ["Then", "Investor marketplace: novelty filter, thesis matching, paid intros", "muted"],
      ];
      return (
        <div className="flex h-full flex-col justify-center gap-6">
          <Reveal p={p} at={0}>
            <h2 className="text-2xl font-medium tracking-tight sm:text-4xl">Where we are</h2>
          </Reveal>
          <div className="space-y-3">
            {rows.map(([k, v, tone], i) => (
              <Reveal key={v} p={p} at={0.1 + i * 0.13}>
                <Panel className="flex items-center gap-4 py-3">
                  <div className="w-24 shrink-0">
                    <Chip tone={tone}>{k}</Chip>
                  </div>
                  <div>{v}</div>
                </Panel>
              </Reveal>
            ))}
          </div>
        </div>
      );
    },
  },
  {
    chapter: "Close",
    title: "Keystone Launch Lab",
    caption: "Keystone Launch Lab: where good ideas get built, tested and funded.",
    seconds: 7,
    render: (p) => (
      <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
        <Reveal p={p} at={0}>
          <div className="text-primary font-mono text-xs tracking-[0.3em] uppercase sm:text-sm">Keystone Launch Lab</div>
        </Reveal>
        <Reveal p={p} at={0.12}>
          <h1 className="max-w-4xl text-4xl font-medium tracking-tight sm:text-5xl">Where good ideas get <span className="text-shimmer">built, tested and funded.</span></h1>
        </Reveal>
        <Reveal p={p} at={0.4} className="grid grid-cols-1 gap-4 text-center sm:grid-cols-3 sm:gap-6 sm:text-left">
          {[
            ["Founders", "a real company, not just an idea"],
            ["Investors", "vetted deal flow that fits"],
            ["Customers", "better products, sooner"],
          ].map(([h, b]) => (
            <div key={h}>
              <div className="font-semibold">{h}</div>
              <div className="text-muted-foreground text-sm">{b}</div>
            </div>
          ))}
        </Reveal>
      </div>
    ),
  },
];

export function DemoPlayer() {
  const [pos, setPos] = useState({ index: 0, elapsed: 0 });
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [chrome, setChrome] = useState(true);
  const last = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const { index, elapsed } = pos;
  const scene = SCENES[index]!;
  const total = scene.seconds * 1000;
  const p = Math.min(1, elapsed / total);
  const atEnd = index === SCENES.length - 1 && elapsed >= total;

  const go = useCallback((i: number) => {
    setPos({ index: Math.max(0, Math.min(SCENES.length - 1, i)), elapsed: 0 });
  }, []);

  const togglePlay = useCallback(() => {
    if (atEnd) {
      setPos({ index: 0, elapsed: 0 });
      setPlaying(true);
    } else setPlaying((v) => !v);
  }, [atEnd]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = (now: number) => {
      if (last.current !== null) {
        const dt = (now - last.current) * speed;
        setPos((prev) => {
          const dur = SCENES[prev.index]!.seconds * 1000;
          const e = prev.elapsed + dt;
          if (e < dur) return { ...prev, elapsed: e };
          if (prev.index < SCENES.length - 1) return { index: prev.index + 1, elapsed: 0 };
          return { ...prev, elapsed: dur };
        });
      }
      last.current = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [playing, speed]);

  // On small screens a scene can be taller than the stage: glide down as it plays.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const room = el.scrollHeight - el.clientHeight;
    el.scrollTop = room > 0 ? room * ramp(p, 0.35, 0.9) : 0;
  }, [p, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight") go(index + 1);
      else if (e.key === "ArrowLeft") go(index - 1);
      else if (e.key.toLowerCase() === "h") setChrome((v) => !v);
      else if (e.key.toLowerCase() === "f") setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1));
      else if (e.key.toLowerCase() === "r") {
        go(0);
        setPlaying(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [go, index, togglePlay]);

  // Swipe left or right to change scenes on touch screens.
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) touch.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    const t = e.changedTouches[0];
    touch.current = null;
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(t.clientY - start.y) * 1.5) go(index + (dx < 0 ? 1 : -1));
  };

  const btn = "hover:text-foreground hover:border-primary/50 flex h-9 items-center rounded-sm border px-3 transition-colors";

  return (
    <div className="bg-background fixed inset-0 z-50 flex flex-col overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="grid-bg absolute inset-0 opacity-70" />
        <div className="aurora absolute -top-24 left-1/2 h-[380px] w-[680px] max-w-[120vw] -translate-x-1/2" />
        <div className="scanline absolute inset-x-0 top-0 h-48 opacity-40" />
      </div>

      <div className="relative flex items-center justify-between px-5 pt-4 sm:px-8 sm:pt-5">
        <Link href="/" className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden className="h-5 w-5">
            <path d="M6 7h20l-5 19H11L6 7Z" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
            <path d="M13 13h6" stroke="var(--primary)" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">Keystone <span className="text-muted-foreground font-normal">Launch Lab</span></span>
        </Link>
        <div className="text-muted-foreground flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] uppercase">
          <span className={`bg-primary h-1.5 w-1.5 rounded-full ${playing && !atEnd ? "ping-dot" : ""}`} />
          {scene.chapter}
        </div>
        <div className="text-muted-foreground font-mono text-xs tabular-nums">
          {String(index + 1).padStart(2, "0")} / {SCENES.length}
        </div>
      </div>

      <div ref={stage} className="relative mx-auto w-full max-w-6xl flex-1 overflow-y-auto px-5 py-4 sm:px-8 sm:py-6">
        <div key={index} className="scene-in h-full">
          {scene.render(p)}
        </div>
      </div>

      <div className="relative px-5 pt-2 pb-3 sm:px-8 sm:pb-4">
        <div key={index} className="rise mx-auto max-w-4xl text-center text-sm leading-snug sm:text-lg">
          {scene.caption}
        </div>
      </div>

      <div className="relative flex gap-1 px-5 pb-3 sm:px-8 sm:pb-4">
        {SCENES.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to ${s.title}`}
            onClick={() => go(i)}
            className="group flex h-4 flex-1 items-center"
          >
            <span className="bg-muted block h-1 w-full overflow-hidden rounded-full transition-all group-hover:h-1.5">
              <span
                className="bg-primary block h-full shadow-[0_0_10px_var(--primary)]"
                style={{ width: `${i < index ? 100 : i === index ? p * 100 : 0}%` }}
              />
            </span>
          </button>
        ))}
      </div>

      {chrome ? (
        <div className="text-muted-foreground relative flex items-center justify-center gap-2 pb-[max(1rem,env(safe-area-inset-bottom))] font-mono text-xs tracking-[0.1em] uppercase sm:gap-3 sm:pb-5">
          <button type="button" className={btn} onClick={() => go(index - 1)}>
            Back
          </button>
          <button
            type="button"
            className="bg-primary text-primary-foreground flex h-9 items-center rounded-sm px-5 shadow-[0_0_24px_-6px_var(--primary)] transition hover:brightness-110"
            onClick={togglePlay}
          >
            {atEnd ? "Replay" : playing ? "Pause" : "Play"}
          </button>
          <button type="button" className={btn} onClick={() => go(index + 1)}>
            Next
          </button>
          <button type="button" className={`${btn} tabular-nums`} onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}>
            {speed}x
          </button>
          <span className="ml-2 hidden text-xs lg:inline">Space play or pause · arrows skip · F speed · H hide controls · R restart</span>
        </div>
      ) : null}
    </div>
  );
}
