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

const cart = (page: Page) => page.getByRole("complementary", { name: "Your cart" });
const preview = (page: Page) => page.getByRole("region", { name: "Order preview" });

test("order from the first message to the door @phone", async ({ page, isMobile }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy please");

  // Genie shows dishes and asks. The cart stays empty until the user chooses one.
  const trace = page.getByRole("list", { name: "What Genie did" });
  await expect(trace).toContainText("Searched for spicy dishes");
  const choices = page.getByRole("list", { name: "Choose a dish" }).getByRole("button");
  await expect(choices).toHaveCount(2);
  await expect(choices.first()).toContainText("The best rated");
  await expect(page.getByText("Which one would you like?")).toBeInViewport({ ratio: 1 });
  await expect(preview(page)).toHaveCount(0);
  if (!isMobile) await expect(cart(page)).toContainText("Your cart is empty");

  await choices.first().click();
  await expect(page.getByText(/^I’ll take the .+ from /)).toBeVisible();
  await expect(trace.last()).toContainText("Cart now has 1 ×");
  await expect(preview(page)).toBeVisible();
  if (!isMobile) await expect(cart(page).getByRole("button", { name: /^One more/ })).toBeVisible();

  await ask(page, "make it two");
  await expect(preview(page)).toContainText("2 ×");
  // On a small screen too, the question and the button are both in view.
  await expect(page.getByText("Done. Shall I place it?").last()).toBeInViewport({ ratio: 1 });
  await expect(preview(page).getByRole("button", { name: /Place order/ })).toBeInViewport({ ratio: 1 });
  await preview(page)
    .getByRole("button", { name: /Place order/ })
    .click();

  // Progress is pushed into the chat, without reloading.
  const progress = page.getByRole("list", { name: "Order progress" });
  await expect(progress).toBeVisible();
  await expect(page.getByText("The restaurant accepted your order.")).toBeVisible();
  await expect(page.getByText("Your order was delivered. Enjoy your meal!")).toBeVisible({ timeout: 30_000 });

  // Everything is still there after a reload, and the favourite is offered.
  await page.reload();
  await expect(progress).toBeVisible();
  await page.getByRole("button", { name: "New chat" }).click();
  await expect(page.getByRole("button", { name: /Your usual from/ })).toBeVisible();
});

test("the food side follows the chat, and a dish can be added from it @phone", async ({ page, isMobile }) => {
  await enterAsTestUser(page);
  const dishes = page.getByRole("list", { name: "Dishes" });
  await expect(dishes.getByRole("listitem").first()).toBeVisible();
  // A phone has room for one list: the choices are in the chat there.
  if (!isMobile) {
    await ask(page, "show me some options");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("South Indian");
  }

  await dishes.getByRole("button", { name: /^Add / }).nth(1).click();
  await expect(dishes.getByText("1 in cart")).toBeVisible();
  if (isMobile) await expect(page.getByRole("button", { name: /1 dish in your cart/ })).toBeVisible();
  else await expect(cart(page).getByRole("button", { name: "Review and order" })).toBeVisible();
});

test("an order above ₹2,000 needs two confirmations", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "food for the office party, you choose");
  await preview(page)
    .getByRole("button", { name: /Place order/ })
    .click();

  await expect(preview(page)).toContainText("above ₹2,000");
  await expect(page.getByRole("list", { name: "Order progress" })).toHaveCount(0);
  await preview(page)
    .getByRole("button", { name: /Confirm again/ })
    .click();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
});

test("a stale preview can't be confirmed after the cart changes", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy, you choose");
  await expect(preview(page)).toBeVisible();
  await cart(page)
    .getByRole("button", { name: /One more/ })
    .click();

  await expect(preview(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Review again" }).click();
  await expect(preview(page)).toContainText("2 ×");
});

test("the cart keeps a spending limit until the user drops it", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy under 400, you choose");
  await expect(preview(page)).toBeVisible();
  await cart(page)
    .getByRole("button", { name: /^One more/ })
    .click();
  await expect(cart(page).getByRole("alert")).toContainText("over the ₹400 limit");
  await cart(page).getByRole("button", { name: "Drop the ₹400 limit" }).click();
  await expect(cart(page).getByRole("button", { name: /^One less/ })).toBeVisible();
  await expect(cart(page)).not.toContainText("limit");
});

test("friends add dishes through a shared link and the host sees it live", async ({ page, browser }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy, you choose");
  await cart(page).getByRole("button", { name: "Order with friends" }).click();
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
  await expect(cart(page)).toContainText(dish);
});

test("find a dish without the chat, then order it with Genie @phone", async ({ page, isMobile }) => {
  await enterAsTestUser(page);
  await page.getByRole("link", { name: isMobile ? "Food" : "Restaurants" }).click();
  await page.getByRole("button", { name: "South Indian" }).click();
  await page.getByRole("searchbox").fill("dosa");
  await expect(page).toHaveURL(/cuisine=South\+Indian&query=dosa/);
  const add = page.getByRole("button", { name: /^Add .*Dosa.* from/ });
  await add.first().click();
  await expect(page.getByText(/Dosa.* is in your cart/)).toBeAttached(); // Said to screen readers, the cart shows it.

  // Ordering goes through the chat: a preview, and then a yes.
  if (isMobile) await page.getByRole("button", { name: /1 dish in your cart/ }).click();
  await page.getByRole("button", { name: "Review and order" }).last().click();
  await expect(page.getByText(/^New order from .+: show me the order preview$/)).toBeVisible();
  await preview(page)
    .getByRole("button", { name: /Place order/ })
    .click();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
});

test("a menu shows what is left out, and asks before it changes the restaurant", async ({ page }) => {
  await enterAsTestUser(page);
  await page.goto("/restaurants?cuisine=Desserts");
  await page
    .getByRole("link", { name: /^Full menu/ })
    .first()
    .click();
  await page.getByText(/left out for you/).click();
  await expect(page.getByText(/^Peanut Chikki contains peanut, which you must avoid/)).toBeVisible(); // The test user is allergic to peanuts.
  await page.getByRole("button", { name: /^Add / }).first().click();
  await expect(page.getByText("1 in the cart")).toBeVisible();

  await page.goto("/restaurants?cuisine=Chinese");
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByRole("button", { name: "Keep my cart" }).click();
  await expect(cart(page).getByRole("button", { name: /^Remove/ })).toHaveCount(1);
  const dish = (await page.getByRole("button", { name: /^Add / }).first().getAttribute("aria-label"))!.match(
    /^Add (.*) from/,
  )![1]!;
  await page.getByRole("button", { name: /^Add / }).first().click();
  await page.getByRole("button", { name: "Empty it and add this" }).click();
  await expect(cart(page)).toContainText(dish);
});

test("the orders page cancels an order that the kitchen has not started", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy, you choose");
  await preview(page)
    .getByRole("button", { name: /Place order/ })
    .click();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
  await page.getByRole("link", { name: "Orders" }).click();
  await page.getByRole("button", { name: "Cancel order" }).click();
  await page.getByRole("button", { name: "Yes, cancel it" }).click();
  await expect(page.getByText("Cancelled", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Order again from/ })).toBeVisible();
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

test("an app connects with its token, the page shows it live, and it can be disconnected", async ({
  page,
  request,
}) => {
  await enterAsTestUser(page);
  await page.getByRole("link", { name: "Connect apps" }).click();
  await page.getByRole("button", { name: "Other app" }).click();
  await page.getByRole("button", { name: "Connect another app" }).click();
  const token = await page.getByLabel("Access token").innerText();
  await expect(page.getByText("Waiting for Other app")).toBeVisible();
  const listTools = () =>
    request.post("http://127.0.0.1:4100/mcp", {
      headers: { Authorization: `Bearer ${token.trim()}`, Accept: "application/json, text/event-stream" },
      data: { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} },
    });
  const response = await listTools();
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("place_order");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Other app is connected");
  await page.getByRole("button", { name: "Disconnect Other app" }).click();
  await page.getByRole("button", { name: "Yes, disconnect" }).click();
  await expect(page.getByRole("list", { name: "Your apps" })).toHaveCount(0);
  expect((await listTools()).status()).toBe(401);
  // The login token itself is never readable by scripts in the page.
  expect(await page.evaluate(() => document.cookie)).toBe("");
});

test("a new chat opens empty and never loses what is typed", async ({ page }) => {
  await enterAsTestUser(page);
  await ask(page, "something spicy, you choose");
  await expect(preview(page)).toBeVisible();
  await page.route("**/api/chat/new", async (route) => {
    await new Promise((done) => setTimeout(done, 800)); // A slow server.
    await route.continue();
  });
  await page.getByRole("button", { name: "New chat" }).click();
  await ask(page, "show me something");
  await expect(page.getByText("show me something")).toBeVisible();
  await expect(preview(page)).toHaveCount(0);
});

test("the dish photos load and their makers are credited", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Photo credits" }).click();
  const photo = page.getByRole("main").locator("img").first();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText("Creative Commons BY 2.0")).toBeVisible();
});

test("a reply that finished after the connection broke is recovered, not repeated", async ({ page }) => {
  await enterAsTestUser(page);
  // The backend gets the message and answers, but the browser never hears back.
  await page.route("**/api/chat", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    await route.fetch();
    await route.abort("connectionreset");
  });
  await ask(page, "something spicy, you choose");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(preview(page)).toContainText("1 ×"); // Sending it again would have made it 2.
});
