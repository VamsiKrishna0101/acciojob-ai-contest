import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { startFakeSarvam, tone } from "./fake-sarvam.js";

const sarvam = await startFakeSarvam();
process.env.SARVAM_BASE_URL = sarvam.url;
process.env.SARVAM_API_KEY = "secret-key";
const { createApp } = await import("../src/app.js");
const { toSpokenText } = await import("../src/voice/voice.text.js");
const { env } = await import("../src/env.js");
const { pool } = await import("../src/db/client.js");

afterAll(async () => {
  sarvam.close();
  await pool.end();
});

describe("what Genie says out loud", () => {
  it.each([
    ["**Masala Dosa** is ₹1,272.", "en-IN", "Masala Dosa is 1272 rupees."],
    ["Yeh lo: ₹272. Order kar doon? 🍛", "hi-IN", "Yeh lo: 272 rupaye. Order kar doon?"],
    ["यह ₹272 का है। ऑर्डर कर दूँ?", "hi-IN", "यह 272 रुपये का है। ऑर्डर कर दूँ?"],
    ["இது ₹272. சரியா?", "ta-IN", "இது ₹272. சரியா?"],
    ["Two ideas:\n- Idli Sambar, ₹90\n- Medu Vada", "en-IN", "Two ideas: Idli Sambar, 90 rupees. Medu Vada."],
  ])("%j", (reply, code, text) => expect(toSpokenText(reply)).toMatchObject({ code, text }));

  it("keeps the question at the end of a long reply", () => {
    const { text } = toSpokenText(`${"This one is really very nice. ".repeat(60)}Shall I place it?`);
    expect(text.length).toBeLessThanOrEqual(500);
    expect(text).toMatch(/nice\. Shall I place it\?$/);
  });
});

describe.skipIf(!process.env.TEST_DATABASE_URL)("voice", () => {
  const app = createApp();
  let token: string;
  beforeAll(async () => {
    const profile = { diet: "veg", allergens: [], city: "Bengaluru", budget: 500 };
    token = (await request(app).post("/api/eval/token").send(profile)).body.token;
  });
  beforeEach(() => {
    sarvam.requests.length = 0;
    sarvam.failWith = undefined;
    env.SARVAM_API_KEY = "secret-key";
  });
  const listen = (audio: Buffer = tone()) =>
    request(app).post("/api/voice/listen").auth(token, { type: "bearer" }).type("audio/wav").send(audio);
  const isOn = async () => (await request(app).get("/api/voice").auth(token, { type: "bearer" })).body;
  const speak = (text: string) => request(app).post("/api/voice/speak").auth(token, { type: "bearer" }).send({ text });

  it("writes Hindi the way people type it, and knows the dishes", async () => {
    sarvam.script = [{ transcript: " Kuch teekha chahiye. ", language_code: "hi-IN", language_probability: 0.99 }];
    expect((await listen().expect(200)).body).toEqual({ text: "Kuch teekha chahiye." });

    const [{ path, key, body }] = sarvam.requests as [(typeof sarvam.requests)[0]];
    expect([path, key]).toEqual(["/speech-to-text", "secret-key"]);
    expect(body).toMatchObject({ model: "saaras:v4", mode: "translit", language_code: "unknown" });
    expect(Buffer.from(await body.file.arrayBuffer())).toEqual(tone());
    const dishes = JSON.parse(body.keyterms);
    expect(dishes).toHaveLength(46); // Sarvam takes 50 at most.
    expect(dishes).toContain("Mysore Masala Dosa");
    expect(dishes.join()).not.toMatch(/Large|Combo/);
  });

  it.each([
    ["enakku oru nalla dosai vendum", 0.95, "[ta-IN] enakku oru nalla dosai vendum"],
    ["enakku oru nalla dosai vendum", 0.4, "enakku oru nalla dosai vendum"],
    ["sari", 0.95, "sari"],
  ])("writes a clear Tamil sentence in Tamil script: %j at %d", async (transcript, language_probability, text) => {
    sarvam.script = [{ transcript, language_code: "ta-IN", language_probability }];
    expect((await listen()).body).toEqual({ text });
  });

  it("reads Hinglish from Devanagari, and English as it is", async () => {
    const response = await speak("Yeh mast hai! Order kar doon?").expect(200).expect("Content-Type", /audio/);
    expect(response.body.length).toBeGreaterThan(1000);
    await speak("Shall I place it?").expect(200);
    expect(sarvam.requests.map(({ path }) => path)).toEqual([
      "/transliterate",
      "/text-to-speech/stream",
      "/text-to-speech/stream",
    ]);
    expect(sarvam.requests[1]!.body).toMatchObject({
      text: "[hi-IN] Yeh mast hai! Order kar doon?",
      language_code: "hi-IN",
      model: "bulbul:v4-flash",
    });
    expect(sarvam.requests[2]!.body).toMatchObject({ text: "Shall I place it?", language_code: "en-IN" });
  });

  it("says so when Sarvam fails, without its details or the key", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    sarvam.failWith = 402;
    const { body } = await speak("Hello").expect(502);
    expect(body).toEqual({ error: { code: "VOICE_UNAVAILABLE", message: "The voice service did not answer." } });
    expect(log.mock.calls.join()).toContain("the credit is used up");
    expect(log.mock.calls.join()).not.toContain("secret-key");

    // From now on the web app uses the browser's voice, until Sarvam works again.
    expect(await isOn()).toEqual({ sarvam: false });
    sarvam.failWith = undefined;
    await speak("Hello").expect(200);
    expect(await isOn()).toEqual({ sarvam: true });
    log.mockRestore();
  });

  it("reads the words so far a limited number of times, so the sentence itself always gets through", async () => {
    const preview = () =>
      request(app).post("/api/voice/preview").auth(token, { type: "bearer" }).type("audio/wav").send(tone());
    sarvam.script = [{ transcript: "Kuch teekha" }];
    expect((await preview().expect(200)).body).toEqual({ text: "Kuch teekha" });
    const statuses = await Promise.all(Array.from({ length: 16 }, async () => (await preview()).status));
    expect(statuses).toContain(429);
    await listen().expect(200);
  });

  it("is off without a key", async () => {
    expect(await isOn()).toEqual({ sarvam: true });
    env.SARVAM_API_KEY = "";
    expect(await isOn()).toEqual({ sarvam: false });
    expect((await listen().expect(503)).body.error.code).toBe("VOICE_OFF");
    expect(sarvam.requests).toHaveLength(0);
  });

  it("takes only short recordings from signed-in users", async () => {
    await request(app).post("/api/voice/listen").type("audio/wav").send(tone()).expect(401);
    await request(app).post("/api/voice/speak").send({ text: "Hello" }).expect(401);
    await listen(Buffer.from("not a recording")).expect(400);
    await listen(Buffer.concat([tone(), Buffer.alloc(1_100_000)])).expect(413);
    await speak("").expect(400);
    expect(sarvam.requests).toHaveLength(0);
  });
});
