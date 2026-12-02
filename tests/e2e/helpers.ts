import { expect, type Page } from "@playwright/test";

const MAILPIT = "http://127.0.0.1:54324";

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

export async function signIn(page: Page, email: string) {
  await page.goto("/ventures");
  await expect(page).toHaveURL(/\/login/);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Email me a sign in link" }).click();
  await expect(page.getByRole("status")).toContainText("Check");
  await page.goto(await magicLinkFor(email));
  await expect(page).toHaveURL(/\/ventures$/);
}

export async function createVenture(page: Page, name: string) {
  await page.getByLabel("Product or venture name").fill(name);
  await page.getByRole("button", { name: "Create venture" }).click();
  await expect(page.getByTestId("venture-name")).toHaveText(name);
}
