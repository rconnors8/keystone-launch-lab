import Link from "next/link";
import { Suspense, type CSSProperties, type ReactNode } from "react";
import { KeystoneMark } from "@/components/brand";
import { getUser } from "@/lib/supabase/server";

async function StartButton({ className = "" }: { className?: string }) {
  const user = await getUser();
  return (
    <Link href={user ? "/ventures" : "/login"} className={`btn-primary ${className}`}>
      <span className="bg-primary-foreground h-1.5 w-1.5 rounded-full" />
      {user ? "Go to my ventures" : "Start your venture"}
    </Link>
  );
}

function Start({ className = "" }: { className?: string }) {
  return (
    <Suspense
      fallback={
        <span className={`btn-primary ${className}`}>
          <span className="bg-primary-foreground h-1.5 w-1.5 rounded-full" />
          Start your venture
        </span>
      }
    >
      <StartButton className={className} />
    </Suspense>
  );
}

/** Page frame with hatched gutters, like a blueprint. */
function Frame({ children, id, className = "", inner = "" }: { children: ReactNode; id?: string; className?: string; inner?: string }) {
  return (
    <section id={id} className={`hatch relative scroll-mt-16 ${className}`}>
      <div className={`bg-background relative mx-auto max-w-6xl border-x px-5 py-20 sm:px-10 md:py-28 ${inner}`}>{children}</div>
    </section>
  );
}

/** Stagger delay for reveal animations. */
const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

const ROW = "flex items-center gap-2 rounded-sm border bg-background/60 px-3 py-2.5 text-sm";

/** Idea in, venture engine in the middle, research layer out. Stacks on mobile. */
function FlowDiagram() {
  const phases = ["Idea intake", "Industry placement", "Competitor research", "Customer discovery", "Financial model", "Pitch deck"];
  return (
    <div className="rv relative mt-16 grid gap-6 md:mt-24 md:grid-cols-[1fr_1.3fr_1fr] md:items-center md:gap-14" style={d(150)}>
      <svg className="pointer-events-none absolute inset-0 hidden h-full w-full md:block" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden>
        <path d="M22 30 C 30 30, 28 50, 34 50" stroke="var(--primary)" strokeOpacity=".7" strokeDasharray="1 1.2" className="dash-flow-s" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
        <path d="M22 72 C 30 72, 28 50, 34 50" stroke="var(--primary)" strokeOpacity=".7" strokeDasharray="1 1.2" className="dash-flow-s" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
        <path d="M66 50 C 72 50, 70 28, 78 28" stroke="var(--primary)" strokeOpacity=".7" strokeDasharray="1 1.2" className="dash-flow-s" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
        <path d="M66 50 C 72 50, 70 76, 78 76" stroke="var(--primary)" strokeOpacity=".7" strokeDasharray="1 1.2" className="dash-flow-s" fill="none" vectorEffect="non-scaling-stroke" strokeWidth="1.2" />
      </svg>

      <div className="float relative flex flex-col gap-6">
        <div className="panel p-4">
          <div className="label-mono text-muted-foreground mb-3">Your idea</div>
          <p className="text-sm leading-relaxed">A reusable tag for meal prep containers that pings your phone before food spoils.</p>
        </div>
        <div className="panel space-y-2 p-4">
          {[
            ["FO", "Founders"],
            ["ST", "Students"],
            ["OP", "Operators"],
            ["IN", "Investors"],
          ].map(([a, b], i) => (
            <div key={a} className="flex items-center gap-3">
              <span className="bg-secondary label-mono flex h-6 w-7 items-center justify-center rounded-sm text-[10px]">{a}</span>
              <span className={`label-mono ${i === 3 ? "text-primary" : ""}`}>{b}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="panel beam relative p-4 shadow-[0_0_80px_-20px_var(--primary)]">
        <div className="mb-4 flex items-center gap-2 font-semibold">
          <KeystoneMark className="h-5 w-5" /> Launch Lab
        </div>
        <div className="space-y-2.5">
          {phases.map((p, i) => (
            <div key={p} className={`${ROW} row-scan`} style={d(i * 700)}>
              <span className={`h-1.5 w-1.5 rounded-full ${i < 3 ? "bg-primary" : i === 3 ? "bg-primary ping-dot" : "border-muted-foreground border"}`} />
              <span className={i < 3 ? "" : "text-muted-foreground"}>{p}</span>
              <span className="label-mono text-muted-foreground ml-auto text-[10px]">{i < 3 ? "Done" : `Phase ${i === 3 ? 3 : i === 4 ? 5 : 11}`}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 border-t pt-4">
          {["Learn", "Decide", "Build", "React"].map((s) => (
            <div key={s} className="label-mono text-muted-foreground text-center text-[10px]">
              {s}
            </div>
          ))}
        </div>
      </div>

      <div className="float relative flex flex-col gap-6" style={d(1500)}>
        <div className="panel p-4">
          <div className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <KeystoneMark className="h-4 w-4" /> Research layer
          </div>
          <div className="mt-3 space-y-2">
            {["Market size", "Competitors", "Customers", "Financials"].map((x, i) => (
              <div key={x} className={ROW}>
                <span className={`h-1.5 w-1.5 rounded-full ${i < 2 ? "bg-primary" : "border-muted-foreground border"}`} />
                <span className={i < 2 ? "text-primary" : "text-muted-foreground"}>{x}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel overflow-hidden">
          <div className="flex gap-1.5 border-b px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-[oklch(0.68_0.2_22)]" />
            <span className="h-2 w-2 rounded-full bg-[oklch(0.83_0.14_80)]" />
            <span className="h-2 w-2 rounded-full bg-[oklch(0.76_0.15_158)]" />
          </div>
          <div className="space-y-1 p-3 font-mono text-[11px] leading-relaxed">
            <div className="rv text-muted-foreground" style={d(500)}>&gt; Searching the live web…</div>
            <div className="rv text-primary" style={d(1100)}>&gt; 12 sources verified. 2 facts unverified.</div>
            <div className="rv text-muted-foreground caret" style={d(1700)}>&gt; Battlecard ready.</div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ tag, title, body, visual, flip = false }: { tag: string; title: string; body: string; visual: ReactNode; flip?: boolean }) {
  return (
    <div className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
      <div className={`rv space-y-4 ${flip ? "md:order-2" : ""}`}>
        <span className="tag">{tag}</span>
        <h3 className="text-3xl font-medium tracking-tight sm:text-4xl">{title}</h3>
        <p className="text-muted-foreground leading-relaxed">{body}</p>
      </div>
      <div className="rv panel lift bg-secondary/40 p-3 sm:p-4" style={d(150)}>
        <div className="panel p-4 sm:p-5">{visual}</div>
      </div>
    </div>
  );
}

function Bar({ label, value, note, tone }: { label: string; value: number; note: string; tone: "ok" | "warn" }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className={`label-mono rounded-sm px-1.5 py-0.5 text-[10px] ${tone === "ok" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>{note}</span>
      </div>
      <div className="bg-muted h-2 rounded-full">
        <div className="grow bg-primary h-full rounded-full shadow-[0_0_12px_var(--primary)]" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function IsoIcon({ kind }: { kind: 0 | 1 | 2 }) {
  const s = { stroke: "currentColor", strokeWidth: 1.2, fill: "none" } as const;
  return (
    <svg viewBox="0 0 120 90" className="float text-muted-foreground h-24 w-full" style={d(kind * 900)} aria-hidden>
      {kind === 0 && (
        <g {...s}>
          <path d="M60 20 L90 35 L60 50 L30 35 Z" />
          <path d="M60 35 L75 42 L60 50 L45 42 Z" stroke="var(--primary)" />
          <path d="M30 35 V50 L60 65 L90 50 V35" />
          <path d="M90 42 H108 M12 48 H30" strokeDasharray="2 3" />
        </g>
      )}
      {kind === 1 && (
        <g {...s}>
          <path d="M60 14 L94 30 L60 46 L26 30 Z" stroke="var(--primary)" />
          <path d="M26 42 L60 58 L94 42" />
          <path d="M26 54 L60 70 L94 54" />
        </g>
      )}
      {kind === 2 && (
        <g {...s}>
          <path d="M22 20 h18 v18 h-18 Z M51 20 h18 v18 h-18 Z M80 20 h18 v18 h-18 Z" />
          <path d="M31 38 V50 H89 V38 M60 38 V60" strokeDasharray="2 3" />
          <path d="M51 60 h18 v18 h-18 Z" stroke="var(--primary)" />
        </g>
      )}
    </svg>
  );
}

export default function Home() {
  return (
    <>
        {/* Hero */}
        <Frame inner="overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="grid-bg absolute inset-0" />
            <div className="aurora absolute top-0 left-1/2 h-[420px] w-[620px] -translate-x-1/2" />
            <div className="scanline absolute inset-x-0 top-0 h-40 opacity-60" />
          </div>
          <div className="relative text-center">
            <span className="tag rise gap-2">
              <span className="bg-primary ping-dot h-1.5 w-1.5 rounded-full" />
              Startup simulation
            </span>
            <h1 className="rise mx-auto mt-6 max-w-4xl text-5xl leading-[1.05] font-medium tracking-tight sm:text-6xl md:text-7xl" style={d(120)}>
              Your Idea, <span className="text-shimmer">Investor Ready</span>
            </h1>
            <p className="rise text-muted-foreground mx-auto mt-6 max-w-2xl text-lg leading-relaxed" style={d(260)}>
              Keystone Launch Lab walks founders from a raw idea to a researched, scored, pitch ready company, then hands
              the best ventures to the investors most likely to back them.
            </p>
            <div className="rise mx-auto mt-10 flex max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center" style={d(400)}>
              <Start className="w-full sm:w-auto" />
              <Link href="/demo" className="btn-outline w-full sm:w-auto">
                Watch the demo
              </Link>
            </div>
          </div>
          <FlowDiagram />
        </Frame>

        {/* Who */}
        <Frame id="who" className="border-t">
          <div className="rv text-center">
            <div className="label-mono text-muted-foreground">Built for three sides</div>
            <h2 className="mx-auto mt-4 max-w-3xl text-3xl font-medium tracking-tight sm:text-5xl">
              Founders build. Investors find. Customers win.
            </h2>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              ["Founders", "A guided path from idea to demo day, with real research, a mentor, and a business plan, deck and model at the end."],
              ["Investors", "Vetted, novel ventures that match your thesis, each with a full data room. No cold pitch decks."],
              ["Customers", "Good products that would have died at the idea stage finally get built and reach them."],
            ].map(([h, b], i) => (
              <div key={h} className="rv panel lift p-6" style={d(i * 120)}>
                <div className="label-mono text-primary">{String(i + 1).padStart(2, "0")}</div>
                <div className="mt-4 text-xl font-medium">{h}</div>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{b}</p>
              </div>
            ))}
          </div>
        </Frame>

        {/* Features */}
        <Frame id="how" className="border-t">
          <div className="space-y-24 md:space-y-32">
            <Feature
              tag="Sourced research"
              title="Facts With Receipts"
              body="Claude searches the live web to place your idea in an industry, size the market and map real competitors. Every number carries its source link, or is clearly labeled unverified."
              visual={
                <div className="space-y-4">
                  <div className="label-mono text-muted-foreground">Market sizing · sample</div>
                  <Bar label="TAM  $4.1B kitchen storage" value={100} note="Sourced" tone="ok" />
                  <Bar label="SAM  $620M reusable labels" value={45} note="Sourced" tone="ok" />
                  <Bar label="SOM  $9M campus towns" value={12} note="Unverified" tone="warn" />
                </div>
              }
            />
            <Feature
              flip
              tag="Mentor"
              title="A Coach That Knows The Rules"
              body="A mentor guides every phase and explains exactly how the simulation works, using the founder's live numbers. Guided, Sprint and Hardcore modes change how much it hands you."
              visual={
                <div className="space-y-3 text-sm">
                  <div className="bg-primary text-primary-foreground ml-auto w-fit max-w-[85%] rounded-md px-3 py-2">How is my score worked out?</div>
                  <div className="bg-secondary w-fit max-w-[92%] rounded-md px-3 py-2 leading-relaxed">
                    Each phase scores 0 to 100 from checks in code. Competitor research: 80. Map five direct competitors to
                    earn the last 20 points.
                  </div>
                </div>
              }
            />
            <Feature
              tag="Scorecard"
              title="Scores Investors Can Trust"
              body="Rules in code, never AI opinions, score every phase. Scores roll up into a readiness scorecard across six dimensions, from customer clarity to narrative."
              visual={
                <div className="space-y-3">
                  {[
                    ["Customer clarity", 86],
                    ["Competitive edge", 81],
                    ["Unit economics", 74],
                    ["Narrative", 88],
                  ].map(([d, v]) => (
                    <div key={d}>
                      <div className="mb-1 flex justify-between text-sm">
                        <span>{d}</span>
                        <span className="font-mono tabular-nums">{v}</span>
                      </div>
                      <div className="bg-muted h-1.5 rounded-full">
                        <div className="grow bg-success h-full rounded-full" style={{ width: `${v}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              }
            />
          </div>
        </Frame>

        {/* Investors */}
        <Frame id="investors" className="border-t">
          <h2 className="rv max-w-4xl text-3xl leading-tight font-medium tracking-tight sm:text-5xl">
            <span className="text-muted-foreground">A filter that carries founders</span> from raw idea to the right investor,
            one scored decision at a time.
          </h2>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              ["Simulate", "Thirteen phases in four acts: understand, design, launch and raise. Each one ends in a real deliverable."],
              ["Score", "Readiness scores plus a novelty check: our research confirms the product does not already exist."],
              ["Match", "Qualified ventures are matched to investors by thesis, stage and check size. Investors pay for the intro."],
            ].map(([h, b], i) => (
              <div key={h} className="rv panel lift p-6" style={d(i * 120)}>
                <IsoIcon kind={i as 0 | 1 | 2} />
                <div className="mt-4 text-xl font-medium">{h}</div>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{b}</p>
              </div>
            ))}
          </div>
        </Frame>

        {/* Final call to action */}
        <section className="hatch relative overflow-hidden border-t">
          <div className="bg-background relative mx-auto max-w-6xl border-x px-5 pt-28 pb-40 text-center">
            {[
              [12, 22],
              [28, 70],
              [70, 18],
              [86, 60],
              [50, 82],
              [8, 55],
              [92, 30],
            ].map(([x, y], i) => (
              <span key={i} className="bg-primary/70 float absolute h-1.5 w-1.5 rounded-[1px]" style={{ left: `${x}%`, top: `${y}%`, ...d(i * 600) }} />
            ))}
            <div aria-hidden className="aurora pointer-events-none absolute top-1/2 left-1/2 h-72 w-[520px] max-w-full -translate-x-1/2 -translate-y-1/2" />
            <h2 className="rv glow-text relative text-4xl font-medium tracking-tight sm:text-6xl">Try Launch Lab Now.</h2>
            <div className="rv relative mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row" style={d(150)}>
              <Start />
              <Link href="/demo" className="btn-outline">
                Watch the demo
              </Link>
            </div>
          </div>
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-40"
            style={{
              backgroundImage:
                "linear-gradient(135deg, transparent 40%, oklch(1 0 0 / 10%) 40% 60%, transparent 60%), linear-gradient(45deg, transparent 40%, oklch(1 0 0 / 10%) 40% 60%, transparent 60%)",
              backgroundSize: "96px 96px",
            }}
          />
        </section>
    </>
  );
}
