import { expect, test, type Page } from "@playwright/test";
import postgres from "postgres";

const MAILPIT = "http://127.0.0.1:54324";
const DB_URL = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

/** Pulls the magic link for `email` out of the local Mailpit inbox. */
async function magicLinkFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const { messages } = (await res.json()) as { messages: { ID: string }[] };
    if (messages?.length) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${messages[0]!.ID}`)).json()) as { Text: string };
      const link = msg.Text.match(/https?:\/\/\S+/)?.[0];
      if (link) return link.replace(/[)\]]+$/, "");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No magic link email for ${email}`);
}

async function signIn(page: Page, email: string) {
  await page.goto("/ventures");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a sign in link" }).click();
  await expect(page.getByRole("status")).toContainText("Check");
  await page.goto(await magicLinkFor(email));
  await expect(page).toHaveURL(/\/ventures$/);
}

test("placeholder phase runs Learn, Decide, Build and React end to end", async ({ page }) => {
  const email = `founder+${Date.now()}@example.com`;
  await signIn(page, email);

  // Create a venture
  await page.getByLabel("Product or venture name").fill("Sunrise Lemonade");
  await page.getByLabel("Budget you could put in (USD, optional)").fill("6000");
  await page.getByRole("button", { name: "Create venture" }).click();
  await expect(page.getByTestId("venture-name")).toHaveText("Sunrise Lemonade");
  await expect(page.getByTestId("resource-cash")).toHaveText("$6,000");
  await expect(page.getByTestId("rail-phase-0")).toHaveAttribute("data-status", "active");
  await expect(page.getByTestId("rail-phase-1")).toBeDisabled();

  // Learn
  await expect(page.getByTestId("step-learn")).toHaveAttribute("data-active", "true");
  await page.getByRole("button", { name: "Got it, continue" }).click();

  // Decide
  await expect(page.getByTestId("step-decide")).toHaveAttribute("data-active", "true");
  await page.getByTestId("choice-nights_weekends").click();
  await page.getByRole("button", { name: "Lock in decision" }).click();
  await expect(page.getByTestId("resource-burn")).toHaveText("$200 a month");
  await expect(page.getByTestId("resource-runway")).toHaveText("30 months");

  // Build: AI draft through the background job (fake provider when no API key)
  await expect(page.getByTestId("step-build")).toHaveAttribute("data-active", "true");
  await page.getByRole("button", { name: "Draft with the mentor" }).click();
  await expect(page.getByTestId("draft-text")).toHaveValue(/nights and weekends/i, { timeout: 30_000 });
  await page.getByTestId("draft-text").fill("I will keep my job and build Sunrise Lemonade at night until real customers ask for it.");
  await page.getByRole("button", { name: "Save edits" }).click();
  await expect(page.getByText("Version 2")).toBeVisible();
  await page.getByRole("button", { name: "Approve" }).click();

  // React
  await expect(page.getByTestId("step-react")).toHaveAttribute("data-active", "true");
  await expect(page.getByTestId("realized-effects")).toContainText("Burn up $200 a month");
  await page.getByRole("button", { name: "Score this phase" }).click();
  await expect(page.getByTestId("phase-score")).toHaveText("100");
  await expect(page.getByTestId("rail-phase-0")).toHaveAttribute("data-status", "done");
  await expect(page.getByTestId("rail-phase-1")).toHaveAttribute("data-status", "active");

  // Next phase unlocked but not built yet
  await page.getByRole("button", { name: "Continue to phase 1" }).click();
  await expect(page.getByText("This phase is not built yet")).toBeVisible();

  // Revisit: change the decision, numbers replay
  await page.getByTestId("rail-phase-0").click();
  await page.getByRole("button", { name: "Change this decision" }).click();
  await page.getByTestId("choice-full_time").click();
  await page.getByRole("button", { name: "Lock in decision" }).click();
  await expect(page.getByTestId("step-build")).toHaveAttribute("data-active", "true");
  await expect(page.getByTestId("resource-burn")).not.toHaveText("$200 a month");
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Score this phase" }).click();
  await expect(page.getByTestId("phase-summary")).toBeVisible();

  // History has the creation snapshot and two phase completions
  await expect(page.getByTestId("history").locator("li")).toHaveCount(3);

  // Rule 5: every AI call was logged with tokens and cost
  const ventureId = page.url().split("/").pop()!;
  const sql = postgres(DB_URL, { max: 1 });
  try {
    const rows = await sql`select provider, operation, cost_usd from usage_log where venture_id = ${ventureId}`;
    expect(rows.length).toBeGreaterThanOrEqual(1);
    expect(rows[0]!.operation).toBe("phase0.build.draft");
    const [snap] = await sql`select count(*)::int as n from venture_snapshots where venture_id = ${ventureId}`;
    expect(snap!.n).toBe(3);
  } finally {
    await sql.end();
  }
});

test("another user cannot read someone else's venture", async ({ page, browser }) => {
  await signIn(page, `owner+${Date.now()}@example.com`);
  await page.getByLabel("Product or venture name").fill("Private Co");
  await page.getByRole("button", { name: "Create venture" }).click();
  await expect(page.getByTestId("venture-name")).toHaveText("Private Co");
  const url = page.url();
  const ventureId = url.split("/").pop()!;

  const other = await browser.newPage();
  await signIn(other, `intruder+${Date.now()}@example.com`);
  const res = await other.request.get(`/api/ventures/${ventureId}`);
  expect(res.status()).toBe(404);
  await other.goto(url);
  await expect(other.getByText("This page could not be found")).toBeVisible();
});
