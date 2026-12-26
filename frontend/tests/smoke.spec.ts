import { expect, test, type Page } from "@playwright/test";

async function enterAsTestUser(page: Page) {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole("button", { name: "Try it without an account" }).click();
  await expect(page.getByLabel("Message Genie")).toBeVisible();
}

async function ask(page: Page, text: string) {
  await page.getByLabel("Message Genie").fill(text);
  await page.keyboard.press("Enter");
}

const ticket = (page: Page) => page.getByRole("complementary", { name: "Your ticket" });
const preview = (page: Page) => page.getByRole("region", { name: "Order preview" });

test("order from the first message to the door @phone", async ({ page, isMobile }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy please");

  // The tool calls are readable, and nothing is ordered yet.
  const trace = page.getByRole("list", { name: "What Genie did" });
  await expect(trace).toContainText("Searched for spicy dishes");
  await expect(trace).toContainText("Cart now has 1 ×");
  await expect(preview(page)).toBeVisible();
  if (!isMobile) await expect(ticket(page).getByRole("button", { name: "Review and order" })).toBeVisible();

  await ask(page, "make it two");
  await expect(preview(page)).toContainText("2 ×");
  await preview(page).getByRole("button", { name: /Place order/ }).click();

  // Progress is pushed into the chat, without reloading.
  const progress = page.getByRole("list", { name: "Order progress" });
  await expect(progress).toBeVisible();
  await expect(page.getByText("The restaurant accepted your order.")).toBeVisible();
  await expect(page.getByText("Your order was delivered. Enjoy your meal!")).toBeVisible({ timeout: 20_000 });

  // Everything is still there after a reload, and the favourite is offered.
  await page.reload();
  await expect(progress).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("button", { name: /Your usual from/ })).toBeVisible();
});

test("an order above ₹2,000 needs two confirmations", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "food for the office party");
  await preview(page).getByRole("button", { name: /Place order/ }).click();

  await expect(preview(page)).toContainText("above ₹2,000");
  await expect(page.getByRole("list", { name: "Order progress" })).toHaveCount(0);
  await preview(page).getByRole("button", { name: /Confirm again/ }).click();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
});

test("a stale preview can't be confirmed after the cart changes", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy please");
  await expect(preview(page)).toBeVisible();
  await ticket(page).getByRole("button", { name: /One more/ }).click();

  await expect(preview(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Review again" }).click();
  await expect(preview(page)).toContainText("2 ×");
});

test("the ticket keeps a spending limit until the user drops it", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy under 400 please");
  await expect(preview(page)).toBeVisible();
  await ticket(page).getByRole("button", { name: /^One more/ }).click();
  await expect(ticket(page).getByRole("alert")).toContainText("over the ₹400 limit");
  await ticket(page).getByRole("button", { name: "Drop the ₹400 limit" }).click();
  await expect(ticket(page).getByRole("button", { name: /^One less/ })).toBeVisible();
  await expect(ticket(page)).not.toContainText("limit");
});

test("friends add dishes through a shared link and the host sees it live", async ({ page, browser }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy please");
  await ticket(page).getByRole("button", { name: "Order with friends" }).click();
  const link = await page.getByLabel("Group order link").inputValue();

  const guest = await (await browser.newContext()).newPage();
  await guest.goto(link);
  const addButtons = guest.getByRole("button", { name: /^Add / });
  await addButtons.first().click();
  await expect(guest.getByText("Type your name first")).toBeVisible();
  await guest.getByLabel("Your name").fill("Asha");
  const dish = (await addButtons.nth(3).getAttribute("aria-label"))!.replace("Add ", "");
  await addButtons.nth(3).click();

  await expect(guest.getByText(`Asha added ${dish}`)).toBeVisible();
  await expect(ticket(page)).toContainText(dish);
});

test("sign up, change the profile, log out and log in again", async ({ page }) => {
  const email = `smoke-${Date.now()}@example.com`;
  await page.goto("/login");
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill("a-long-password");
  await page.getByLabel("Your name").fill("Ravi");
  await page.getByLabel("Jain").check();
  await page.getByLabel("Peanuts").check();
  await page.getByLabel("City").selectOption("Pune");
  await page.getByLabel("Delivery address").fill("12 MG Road, Pune");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: /Hi Ravi!/ })).toBeVisible();
  await expect(page.getByText("Jain dishes without peanuts that deliver in Pune")).toBeVisible();

  await page.getByRole("link", { name: "Profile" }).click();
  await page.getByLabel("Soy").check();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("the-wrong-one");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByRole("alert").first()).toContainText(/password/i);
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page.getByText("without peanuts and soy")).toBeVisible();
});

test("the token page gives a working MCP token", async ({ page, request }) => {
  await enterAsTestUser(page);
  await page.getByRole("link", { name: "Connect apps" }).click();
  await page.getByRole("button", { name: "Create access token" }).click();
  const token = await page.getByLabel("Access token").innerText();
  const response = await request.post("http://127.0.0.1:4100/mcp", {
    headers: { Authorization: `Bearer ${token.trim()}`, Accept: "application/json, text/event-stream" },
    data: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
  });
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("place_order");
  // The login token itself is never readable by scripts in the page.
  expect(await page.evaluate(() => document.cookie)).toBe("");
});

test("a reply that finished after the connection broke is recovered, not repeated", async ({ page }) => {
  await enterAsTestUser(page);
  // The backend gets the message and answers, but the browser never hears back.
  await page.route("**/api/chat", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort("connectionreset");
  });
  await ask(page, "something spicy please");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(preview(page)).toContainText("1 ×"); // Sending it again would have made it 2.
});
