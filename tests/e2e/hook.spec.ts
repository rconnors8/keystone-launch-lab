import { expect, test } from "@playwright/test";
import postgres from "postgres";
import { createVenture, signIn } from "./helpers";

const DB_URL = process.env.DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const JOB = { timeout: 30_000 };

test("phases 0 to 2: intake, industry placement and competitor research end to end", async ({ page }) => {
  test.setTimeout(180_000);
  await signIn(page, `founder+${Date.now()}@example.com`);
  await createVenture(page, "Working title");

  // Phase 0: Learn
  await expect(page.getByTestId("rail-phase-1")).toBeDisabled();
  await page.getByRole("button", { name: "Got it, continue" }).click();

  // Phase 0: Decide (intake)
  await page.getByLabel("Product name").fill("Sunrise Lemonade");
  await page.getByLabel("How is it sold?").selectOption("subscription");
  await page.getByLabel("One sentence description").fill("Cold pressed lemonade delivered to offices every Monday morning");
  await page.getByLabel("Longer description").fill("Weekly office delivery of fresh lemonade in returnable glass bottles.");
  await page.getByLabel("Who do you think buys it?").fill("Office managers at tech companies with 20 to 200 staff");
  await page.getByLabel("Rough price (USD)").fill("49");
  await page.getByLabel("Where are you based?").fill("Albany, NY");
  await page.getByLabel("Budget you could put in (USD)").fill("8000");
  await page.getByRole("button", { name: "Save my idea" }).click();
  await expect(page.getByTestId("venture-name")).toHaveText("Sunrise Lemonade");
  await expect(page.getByTestId("resource-cash")).toHaveText("$8,000");

  // Phase 0: Build (questions, then brief)
  await page.getByRole("button", { name: "Get my questions" }).click();
  await page.getByTestId("answer-q1").fill("The office manager pays; the staff drink it.", JOB);
  await page.getByRole("button", { name: "Save answers" }).click();
  await page.getByRole("button", { name: "Draft with the mentor" }).click();
  await expect(page.getByTestId("draft-text")).toHaveValue(/Product: Sunrise Lemonade/, JOB);
  await page.getByRole("button", { name: "Approve" }).click();

  // Phase 0: React
  await page.getByRole("button", { name: "Score this phase" }).click();
  await expect(page.getByTestId("phase-score")).toHaveText("100");

  // Phase 1
  await page.getByRole("button", { name: "Continue to phase 1" }).click();
  await page.getByRole("button", { name: "Got it, continue" }).click();
  await page.getByRole("button", { name: "Research my industry" }).click();
  await expect(page.getByTestId("classification")).toBeVisible(JOB);
  // Fake research has no sources, so everything must be labeled Unverified (rule 3)
  await expect(page.getByTestId("fact-source")).toHaveCount(0);
  await expect(page.getByTestId("fact-unverified").first()).toBeVisible();
  await page.getByTestId("segment-s2").click();
  await page.getByRole("button", { name: "Confirm placement" }).click();
  await expect(page.getByTestId("step-build")).toHaveAttribute("data-active", "true");
  await expect(page.getByTestId("bottom-up-total")).toContainText("$98,000"); // $49 x 2,000
  await page.getByLabel("Reachable customers").fill("300");
  await page.getByRole("button", { name: "Update bottom up" }).click();
  await expect(page.getByTestId("bottom-up-total")).toContainText("$14,700");
  await page.getByRole("button", { name: "Draft with the mentor" }).click();
  await expect(page.getByTestId("draft-text")).toHaveValue(/beachhead/, JOB);
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Score this phase" }).click();
  await expect(page.getByTestId("phase-summary")).toBeVisible();
  await expect(page.getByTestId("phase-feedback")).toContainText("None of your market size figures has a source");

  // Phase 2
  await page.getByRole("button", { name: "Continue to phase 2" }).click();
  await page.getByRole("button", { name: "Got it, continue" }).click();
  await page.getByRole("button", { name: "Find my competitors" }).click();
  await expect(page.getByTestId("competitor-card").first()).toBeVisible(JOB);
  await expect(page.getByTestId("competitor-card")).toHaveCount(6);
  await page.getByRole("button", { name: /Show all 9/ }).click();
  await expect(page.getByTestId("competitor-card")).toHaveCount(9);
  await expect(page.getByTestId("positioning-map")).toBeVisible();
  const self = page.getByTestId("map-point-__self");
  await self.focus();
  await page.keyboard.press("Shift+ArrowUp");
  await expect(self).toHaveAttribute("aria-label", /Convenience 60/);
  await page.getByTestId("rival-example_competitor_a_fake").click();
  await page
    .getByLabel("The gap you will attack")
    .fill("Nobody delivers fresh pressed lemonade to small offices on a weekly schedule with returnable bottles");
  await page.getByRole("button", { name: "Lock in rival and gap" }).click();
  await page.getByRole("button", { name: "Draft with the mentor" }).click();
  await expect(page.getByTestId("draft-text")).toHaveValue(/The rival to beat: Example Competitor A/, JOB);
  await page.getByRole("button", { name: "Approve" }).click();
  await page.getByRole("button", { name: "Score this phase" }).click();
  await expect(page.getByTestId("phase-summary")).toBeVisible();
  await expect(page.getByTestId("rail-phase-3")).toHaveAttribute("data-status", "active");

  // Battlecard page
  const ventureId = page.url().split("/").pop()!;
  const card = await page.context().newPage();
  await card.goto(`/ventures/${ventureId}/battlecard`);
  await expect(card.getByTestId("battlecard-text")).toContainText("Our gap: Nobody delivers");
  await expect(card.getByTestId("positioning-map")).toBeVisible();

  // Mentor chat streams a reply and saves both turns
  await page.getByLabel("Message the mentor").fill("Is my gap specific enough?");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByTestId("mentor-messages")).toContainText("fake mentor", JOB);

  // Data written for every step
  const sql = postgres(DB_URL, { max: 1 });
  try {
    const ops = await sql`select distinct operation from usage_log where venture_id = ${ventureId} order by operation`;
    expect(ops.map((r) => r.operation)).toEqual([
      "mentor.chat",
      "phase0.brief",
      "phase0.clarify",
      "phase1.research",
      "phase1.summary",
      "phase2.battlecard",
      "phase2.research",
    ]);
    const [comp] =
      await sql`select count(*)::int as n, count(*) filter (where confidence = 'unverified')::int as unv from competitors where venture_id = ${ventureId}`;
    expect(comp).toEqual({ n: 9, unv: 9 });
    await expect.poll(async () => (await sql`select count(*)::int as n from messages where venture_id = ${ventureId}`)[0]!.n).toBe(2);
    const decisions = await sql`select phase, choice from decisions where venture_id = ${ventureId} order by phase`;
    expect(decisions.map((d) => d.choice)).toEqual(["intake", "industry_confirmed", "rival_chosen"]);
  } finally {
    await sql.end();
  }
});

test("another user cannot read someone else's venture or chat", async ({ page, browser }) => {
  await signIn(page, `owner+${Date.now()}@example.com`);
  await createVenture(page, "Private Co");
  const url = page.url();
  const ventureId = url.split("/").pop()!;

  const other = await browser.newPage();
  await signIn(other, `intruder+${Date.now()}@example.com`);
  expect((await other.request.get(`/api/ventures/${ventureId}`)).status()).toBe(404);
  expect((await other.request.get(`/api/ventures/${ventureId}/chat`)).status()).toBe(404);
  expect((await other.request.post(`/api/ventures/${ventureId}/chat`, { data: { message: "hi", phase: 0 } })).status()).toBe(404);
  await other.goto(url);
  await expect(other.getByText("This page could not be found")).toBeVisible();
});
