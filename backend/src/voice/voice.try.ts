import * as voiceService from "./voice.service.js";

/**
 * Genie says a sentence and listens to itself, with the kind of file that a microphone in the web app sends.
 * If that fails when the server starts, the browser's voice is used, and nobody speaks into a voice that can't hear.
 */
export async function tryVoice(sentence: string): Promise<string> {
  try {
    return await voiceService.listen(asWav(await voiceService.speak(sentence, "linear16")));
  } catch (error) {
    voiceService.switchOff();
    throw error;
  }
}

/** Puts the header of a WAV file before samples: one channel, 16 kHz, 16 bits. */
function asWav(samples: Buffer): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "latin1");
  header.writeUInt32LE(36 + samples.length, 4);
  header.write("WAVEfmt ", 8, "latin1");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16_000, 24);
  header.writeUInt32LE(32_000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36, "latin1");
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}
