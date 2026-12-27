import { getDishNames } from "../catalog/catalog.service.js";
import { env } from "../env.js";
import { AppError } from "../middleware/errors.js";
import { ownScript } from "./voice.languages.js";
import { toSpokenText } from "./voice.text.js";

// Speech in and out with Sarvam, which is made for Indian languages and for mixing them
// with English. The key stays here: the browser only sends and receives sound.
// Without a key, or when Sarvam does not answer, the web app uses the browser's own voice.

const TIMEOUT_MS = 20_000;
const REASONS: Record<number, string> = {
  401: "it does not accept the key",
  402: "the credit is used up",
  403: "it does not accept the key",
  429: "too many requests, or the credit is used up",
};

/** When Sarvam does not work, the browser's voice is used for this long. */
const OFF_MS = 10 * 60_000;
let offUntil = 0;

export const isReady = () => Boolean(env.SARVAM_API_KEY) && Date.now() > offUntil;
export const switchOff = () => void (offUntil = Date.now() + OFF_MS);

/** What was said, in the letters people would type it in: "kuch teekha chahiye". Empty if nothing was. Takes WAV. */
export async function listen(recording: Buffer): Promise<string> {
  const form = new FormData();
  // Sarvam refuses a file that doesn't say what it is.
  form.append("file", new Blob([new Uint8Array(recording)], { type: "audio/wav" }), "speech.wav");
  form.append("model", "saaras:v4");
  form.append("mode", "translit");
  form.append("language_code", "unknown");
  // So it hears "Chole Bhature" and not something that sounds like it.
  form.append("keyterms", JSON.stringify(await getDishNames()));
  const response = await callSarvam("speech-to-text", form);
  const { transcript, language_code, language_probability } = (await response.json()) as {
    transcript?: string;
    language_code?: string | null;
    language_probability?: number | null;
  };
  const text = transcript?.trim() ?? "";
  const script = ownScript(text, language_code ?? undefined, language_probability ?? undefined);
  return script ? write(text, script) : text;
}

/** Genie's reply as MP3, or as bare samples at 16 kHz. */
export async function speak(reply: string, format: "mp3" | "linear16" = "mp3"): Promise<Buffer> {
  const { text, code, voice, isHinglish } = toSpokenText(reply);
  const response = await callSarvam("text-to-speech/stream", {
    text: isHinglish ? await write(text, code) : text,
    language_code: code,
    model: "bulbul:v4-flash",
    speaker: voice,
    output_audio_codec: format,
    ...(format === "linear16" && { speech_sample_rate: 16_000 }),
  });
  return Buffer.from(await response.arrayBuffer());
}

/** Writes Latin letters in the script of a language: "Order kar doon?" becomes "ऑर्डर कर दूँ?". If that fails, the text stays as it is. */
async function write(text: string, language: string): Promise<string> {
  try {
    const response = await callSarvam("transliterate", {
      input: text,
      source_language_code: "en-IN",
      target_language_code: language,
    });
    return ((await response.json()) as { transliterated_text?: string }).transliterated_text || text;
  } catch {
    return text;
  }
}

async function callSarvam(path: string, body: FormData | object): Promise<Response> {
  if (!env.SARVAM_API_KEY) throw new AppError(503, "VOICE_OFF", "This server has no voice service.");
  const isForm = body instanceof FormData;
  const response = await fetch(`${env.SARVAM_BASE_URL}/${path}`, {
    method: "POST",
    headers: { "api-subscription-key": env.SARVAM_API_KEY, ...(!isForm && { "Content-Type": "application/json" }) },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch((error: Error) => error);
  if (response instanceof Response && response.ok) {
    offUntil = 0;
    return response;
  }
  if (response instanceof Response && [401, 402, 403].includes(response.status)) switchOff();

  const [reason, details] =
    response instanceof Response
      ? [
          REASONS[response.status] ?? "it refused the request",
          `${response.status} ${(await response.text()).slice(0, 300)}`,
        ]
      : ["it cannot be reached", response.message];
  console.error(`Sarvam, ${path}: ${reason} (${details})`);
  throw new AppError(502, "VOICE_UNAVAILABLE", `Sarvam doesn't work right now: ${reason}.`);
}
