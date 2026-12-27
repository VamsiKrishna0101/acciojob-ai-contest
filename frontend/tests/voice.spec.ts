import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { followSpeech } from "../src/lib/voice/speech";

// The browser gets a recording as its microphone: a second of silence, a tone, and a pause, again and
// again. For the whole order, the stand-in for Sarvam hears "Kuch spicy chahiye.", "Pehla wala." and then "Haan, kar do."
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
  const screen = await openScreen(page);

  // One tap, and from here on nothing but talking. The words are there before the sentence is sent.
  await expect(screen.getByRole("status")).toHaveText("Genie is listening");
  await expect(screen.getByText("“Kuch spicy chahiye.”")).toBeVisible();
  expect(sent).toHaveLength(0);
  await expect(screen).toBeHidden();
  const voice = page.getByRole("region", { name: "Voice" });
  const log = page.getByRole("log", { name: "Conversation" });
  await expect(log.getByText("Kuch spicy chahiye.")).toBeVisible();
  await expect(voice.getByRole("status")).toHaveText("Talking");
  await expect(page.getByRole("list", { name: "Choose a dish" }).getByRole("button")).toHaveCount(2);
  await expect(voice.getByText("Say the dish you want")).toBeVisible();
  await expect(log.getByText("Pehla wala.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Order preview" })).toBeVisible();
  await expect(voice.getByRole("status")).toHaveText("Listening");
  await expect(voice.getByText("Say “haan, kar do” to order it")).toBeVisible();
  await expect(log.getByText("Haan, kar do.")).toBeVisible();
  await expect(page.getByRole("list", { name: "Order progress" })).toBeVisible();
  expect(sent.map((body) => JSON.parse(body).voice)).toEqual([true, true, true]);

  await voice.getByRole("button", { name: "Stop" }).click();
  await expect(voice).toBeHidden();
  await expect(page.getByLabel("Message Genie")).toBeVisible();
});

test("the voice screen closes with the cross, and sends nothing", async ({ page }) => {
  const sent: string[] = [];
  page.on("request", (request) => request.method() === "POST" && sent.push(new URL(request.url()).pathname));
  const screen = await openScreen(page);
  await page.route("**/api/voice/preview", (route) => route.fulfill({ json: { text: "Kuch spicy" } }));
  // The last moment: the sentence is complete, and the answer of Sarvam is on its way.
  await page.route("**/api/voice/listen", async (route) => {
    await expect(screen.getByRole("status")).toHaveText("Got it");
    await route.fulfill({ json: { text: "Kuch spicy chahiye." } });
    await screen.getByRole("button", { name: "Close" }).click();
  });
  await expect(screen).toBeHidden();
  await expect(page.getByRole("button", { name: "Talk to Genie" })).toBeFocused();
  await page.waitForTimeout(1000);
  expect(sent).toContain("/api/voice/listen");
  expect(sent).not.toContain("/api/chat");
});

test("a microphone that doesn't work says why, and can be tried again", async ({ page }) => {
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    let tries = 0;
    navigator.mediaDevices.getUserMedia = (wanted) =>
      tries++ === 0 ? Promise.reject(new DOMException("Permission denied", "NotAllowedError")) : open(wanted);
  });
  await page.route("**/api/voice/{preview,listen}", (route) => route.fulfill({ json: { text: "" } }));
  const screen = await openScreen(page);
  await expect(screen.getByRole("status")).toHaveText("Mic is blocked");
  await expect(screen.getByRole("alert")).toContainText("allow the microphone");
  await screen.getByRole("button", { name: "Try again" }).click();
  await expect(screen.getByRole("status")).toHaveText("Genie is listening");

  // Another microphone can be picked, and it is remembered.
  const microphones = screen.getByRole("combobox", { name: "Microphone" });
  await microphones.selectOption({ label: "Fake Audio Input 2" });
  await expect(screen.getByRole("status")).toHaveText("Genie is listening");
  await screen.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Talk to Genie" }).click();
  await expect(microphones.locator("option:checked")).toHaveText("Fake Audio Input 2");
});

test("goes on to the next microphone when no sound comes from the first", async ({ page }) => {
  await page.addInitScript(() => {
    const open = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (wanted) => {
      const stream = await open(wanted);
      if ((wanted!.audio as MediaTrackConstraints).deviceId) return stream;
      const { stream: silent } = new AudioContext().createMediaStreamDestination();
      Object.defineProperty(silent.getAudioTracks()[0], "label", { value: stream.getAudioTracks()[0]!.label });
      return silent;
    };
  });
  await page.route("**/api/voice/{preview,listen}", (route) => route.fulfill({ json: { text: "" } }));
  const screen = await openScreen(page);
  await expect(screen.getByText("No sound comes from this microphone. Is it muted?")).toBeVisible();
  await expect(screen.getByText(/so Genie listens with Fake Audio Input 1 now/)).toBeVisible({ timeout: 12_000 });
  await expect(screen.getByText("I can hear you.")).toBeVisible();
  await expect(screen.getByRole("combobox", { name: "Microphone" }).locator("option:checked")).toHaveText(
    "Fake Audio Input 1",
  );
});

test("says why Sarvam doesn't work, and goes on with the browser's voice", async ({ page }) => {
  await page.addInitScript(() => {
    class Recogniser {
      onstart = () => {};
      onresult = (_: object) => {};
      onend = () => {};
      start() {
        setTimeout(() => this.onstart(), 50);
        setTimeout(() => this.onresult({ results: [[{ transcript: "Kuch spicy chahiye" }]] }), 1500);
        setTimeout(() => this.onend(), 2000);
      }
      stop() {}
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: Recogniser, webkitSpeechRecognition: Recogniser });
  });
  const message = "Sarvam doesn't work right now: the credit is used up.";
  await page.route("**/api/voice/{preview,listen}", (route) =>
    route.fulfill({ status: 502, json: { error: { code: "VOICE_UNAVAILABLE", message } } }),
  );
  const screen = await openScreen(page);
  await expect(screen.getByText(`${message} So this is your browser's voice. Say it once more.`)).toBeVisible();
  await expect(screen.getByText("“Kuch spicy chahiye”")).toBeVisible();
  await expect(page.getByRole("log", { name: "Conversation" }).getByText("Kuch spicy chahiye")).toBeVisible();
});

// How loud a microphone is, 0.04 seconds at a time: quiet, 2.5 seconds of speech, quiet.
for (const [name, room, voice] of [
  ["a good microphone", 0.002, 0.08],
  ["a weak laptop microphone", 0.0008, 0.009],
  ["a fan", 0.015, 0.08],
  ["a loud room", 0.03, 0.12],
  ["a laptop that takes out all noise", 0, 0.05],
] as const) {
  test(`hears where a sentence starts and ends with ${name}`, () => {
    const follow = followSpeech();
    const seen: Record<string, number> = {};
    for (let i = 0; i < 200; i++) {
      const time = i * 0.04;
      const isSyllable = time > 1.5 && time < 4 && i % 7 !== 0;
      const wobble = 0.85 + 0.3 * ((i * 37) % 11) * 0.1;
      const level = time < 0.3 ? 0 : (isSyllable ? voice : room) * wobble;
      seen[follow(level, 0.04)] ??= time;
    }
    expect(seen.speaking).toBeGreaterThan(1.5);
    expect(seen.speaking).toBeLessThan(2);
    expect(seen.finished).toBeGreaterThan(5);
    expect(seen.finished).toBeLessThan(5.4);
  });
}

async function openScreen(page: Page) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Try it without an account" }).click();
  await page.getByRole("button", { name: "Talk to Genie" }).click();
  return page.getByRole("dialog", { name: "Talk to Genie" });
}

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
