import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

// The browser gets a recording as its microphone: a second of silence, a tone, and a pause, again and
// again. The stand-in for Sarvam hears "Kuch spicy chahiye." first and then "Haan, kar do."
const RATE = 48_000;
const folder = join(import.meta.dirname, "../test-results");
const microphone = join(folder, "microphone.wav");
mkdirSync(folder, { recursive: true });
writeFileSync(microphone, recording([1, "silence"], [1.2, "tone"], [2.5, "silence"]));

test.use({
  permissions: ["microphone"],
  launchOptions: {
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-audio-capture=${microphone}`,
    ],
  },
});

test("orders by voice, with a spoken yes", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/chat") && request.method() === "POST") sent.push(request.postData()!);
  });
  await page.goto("/login");
  await page.getByRole("button", { name: "Try it without an account" }).click();
  await page.getByRole("button", { name: "Talk to Genie" }).click();

  // One tap, and from here on nothing but talking.
  const voice = page.getByRole("region", { name: "Voice" });
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(voice.getByRole("status")).toHaveText("Listening");
  await expect(log.getByText("Kuch spicy chahiye.")).toBeVisible();
  await expect(voice.getByRole("status")).toHaveText("Talking");
  await expect(page.getByRole("region", { name: "Order preview" })).toBeVisible();
  await expect(voice.getByRole("status")).toHaveText("Listening");
  await expect(voice.getByText("Say “haan, kar do” to order it")).toBeVisible();
  await expect(log.getByText("Haan, kar do.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
  expect(sent.map((body) => JSON.parse(body).voice)).toEqual([true, true]);

  await voice.getByRole("button", { name: "Stop" }).click();
  await expect(voice).toBeHidden();
  await expect(page.getByLabel("Message Genie")).toBeVisible();
});

/** A WAV file of silence and tones, each with its length in seconds. */
function recording(...parts: [seconds: number, kind: "silence" | "tone"][]): Buffer {
  const samples = parts.flatMap(([seconds, kind]) =>
    Array.from({ length: seconds * RATE }, (_, i) =>
      kind === "tone" ? 9000 * Math.sin((2 * Math.PI * 300 * i) / RATE) : 0,
    ),
  );
  const file = Buffer.alloc(44 + samples.length * 2);
  file.write("RIFF", 0, "latin1");
  file.writeUInt32LE(file.length - 8, 4);
  file.write("WAVEfmt ", 8, "latin1");
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write("data", 36, "latin1");
  file.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((sample, i) => file.writeInt16LE(Math.round(sample), 44 + i * 2));
  return file;
}
