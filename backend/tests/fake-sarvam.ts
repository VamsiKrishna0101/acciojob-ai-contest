import { createServer } from "node:http";

/**
 * A stand-in for Sarvam, so the voice can be tested without a key.
 * It "hears" the sentences in `script`, one per recording, and speaks one second of a tone.
 */
export interface Heard {
  transcript: string;
  language_code?: string;
  language_probability?: number;
}
export interface FakeSarvam {
  url: string;
  /** Everything it was asked, newest last. */
  requests: { path: string; key: unknown; body: any }[];
  script: Heard[];
  /** Answers with this status instead, such as 402 when the credit is used up. */
  failWith?: number;
  close: () => void;
}

/** One second of a quiet 440 Hz tone. */
export function tone(rate = 16_000): Buffer {
  const wav = Buffer.alloc(44 + rate * 2);
  wav.write("RIFF", 0, "latin1");
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8, "latin1");
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36, "latin1");
  wav.writeUInt32LE(rate * 2, 40);
  for (let i = 0; i < rate; i++) wav.writeInt16LE(6000 * Math.sin((2 * Math.PI * 440 * i) / rate), 44 + i * 2);
  return wav;
}

export function startFakeSarvam(port = 0): Promise<FakeSarvam> {
  const fake: FakeSarvam = { url: "", requests: [], script: [], close: () => server.close() };
  let recordings = 0;
  let lastSize = Infinity;
  const server = createServer(async (req, res) => {
    if (req.method !== "POST") return void res.writeHead(200).end("ok");
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    const type = req.headers["content-type"] ?? "";
    const raw = new Response(new Uint8Array(Buffer.concat(chunks)), { headers: { "Content-Type": type } });
    const body: any = type.startsWith("multipart/") ? Object.fromEntries(await raw.formData()) : await raw.json();
    fake.requests.push({ path: req.url!, key: req.headers["api-subscription-key"], body });

    const json = (status: number, data: object) =>
      void res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
    if (fake.failWith) return json(fake.failWith, { error: { message: "No credits left" } });
    if (req.url === "/speech-to-text") {
      if (body.file.type !== "audio/wav") {
        return json(400, { error: { message: `Invalid file type: ${body.file.type}` } });
      }
      // The words so far and then the whole sentence: a recording that has grown is still the same one.
      if (body.file.size <= lastSize) recordings++;
      lastSize = body.file.size;
      return json(200, fake.script[(recordings - 1) % fake.script.length] ?? {});
    }
    if (req.url === "/transliterate") {
      return json(200, { transliterated_text: `[${body.target_language_code}] ${body.input}` });
    }
    res.writeHead(200, { "Content-Type": "audio/wav" }).end(tone());
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => {
      fake.url = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
      resolve(fake);
    });
  });
}

// Run directly for the browser smoke test: npm run fake-sarvam
if (process.argv[1]?.endsWith("fake-sarvam.ts")) {
  const fake = await startFakeSarvam(Number(process.env.FAKE_SARVAM_PORT ?? 4020));
  fake.script = [{ transcript: "Kuch spicy chahiye." }, { transcript: "Pehla wala." }, { transcript: "Haan, kar do." }];
  console.log(`Fake Sarvam listening on ${fake.url}`);
}
