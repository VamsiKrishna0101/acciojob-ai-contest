import { openAudio, volumeOf } from "./engine";
import { toWav } from "./wav";

const PAUSE_SECONDS = 1.1; // Longer than a breath, so "kuch teekha... under 300" stays one sentence.
const MAX_SECONDS = 28; // Sarvam takes up to 30.
const GIVE_UP_SECONDS = 9;
/** Seconds kept from before the first loud moment, or the first letter would be missing. */
const LEAD_SECONDS = 0.4;
const QUIET = 0.01;

export interface Microphone {
  /** Records one sentence: starts when the user speaks and ends when they pause. Null if they say nothing. */
  record: () => Promise<Blob | null>;
}

/** Stays open until `signal` aborts, so nothing is lost between two sentences. */
export async function openMicrophone(signal: AbortSignal, onLevel: (level: number) => void): Promise<Microphone> {
  const audio = openAudio();
  const [stream] = await Promise.all([
    navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    }),
    audio.audioWorklet.addModule("/microphone.js"),
  ]);
  const source = audio.createMediaStreamSource(stream);
  const tap = new AudioWorkletNode(audio, "microphone", {
    numberOfOutputs: 0,
    channelCount: 1,
    channelCountMode: "explicit",
  });
  source.connect(tap);
  const close = () => {
    source.disconnect();
    for (const track of stream.getTracks()) track.stop();
  };
  if (signal.aborted) close();
  signal.addEventListener("abort", close, { once: true });

  const record = () =>
    new Promise<Blob | null>((resolve, reject) => {
      let pieces: Float32Array[] = [];
      let noise = QUIET;
      let loudInARow = 0;
      let speaking = false;
      let waited = 0;
      let quiet = 0;

      const finish = (recording: Blob | null) => {
        tap.port.onmessage = null;
        signal.removeEventListener("abort", onAbort);
        onLevel(0);
        resolve(recording);
      };
      const onAbort = () => {
        tap.port.onmessage = null;
        reject(signal.reason);
      };
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });

      tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        const seconds = data.length / audio.sampleRate;
        const level = volumeOf(data);
        onLevel(Math.min(1, level * 7));
        pieces.push(data);

        // A fan or a street is steady: the limit goes up slowly with it, and down at once when it is quiet.
        noise = Math.min(level + 0.001, noise * 1.01);
        const isLoud = level > Math.max(QUIET, noise * 2.5) * (speaking ? 0.7 : 1);
        if (!speaking) {
          loudInARow = isLoud ? loudInARow + 1 : 0;
          speaking = loudInARow >= 3; // A click or a knock is shorter.
          if (!speaking) pieces = pieces.slice(-Math.ceil(LEAD_SECONDS / seconds));
          waited += seconds;
          if (!speaking && waited > GIVE_UP_SECONDS) finish(null);
          return;
        }
        quiet = isLoud ? 0 : quiet + seconds;
        if (quiet > PAUSE_SECONDS || pieces.length * seconds > MAX_SECONDS) finish(toWav(pieces, audio.sampleRate));
      };
    });
  return { record };
}
