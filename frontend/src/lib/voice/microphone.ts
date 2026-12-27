import { openAudio, volumeOf } from "./engine";
import { followSpeech } from "./speech";
import { toWav } from "./wav";

const MAX_SECONDS = 28; // Sarvam takes up to 30.
const GIVE_UP_SECONDS = 8;
/** Seconds kept from before the first loud moment, or a soft first word would be cut. */
const LEAD_SECONDS = 1.2;
const START_SECONDS = 5;
const MUTED_SECONDS = 3;
/** Levels below these are no sound at all, and nothing that could be a voice. */
const MUTED = 0.0001;
const AUDIBLE = 0.001;

export interface MicrophoneInfo {
  id: string;
  name: string;
}

export interface Take {
  recording: Blob;
  /** False when it was hard to tell whether somebody spoke. Then it is everything that was recorded. */
  isSpeech: boolean;
}

export interface Microphone extends MicrophoneInfo {
  /** Records one sentence: starts when the user speaks and ends when they pause. Null if there was no sound. */
  record: (onSpeech: (soFar: () => Blob) => void) => Promise<Take | null>;
  /** Ends the sentence now. */
  finish: () => void;
  close: () => void;
}

/** Stays open until it is closed or `signal` aborts, so nothing is lost between two sentences. */
export async function openMicrophone(
  id: string,
  { signal, onLevel, onMuted }: { signal: AbortSignal; onLevel: (level: number) => void; onMuted: () => void },
): Promise<Microphone> {
  const audio = openAudio();
  const [stream] = await Promise.all([
    listenTo(id).catch((error) => {
      if (id && error.name === "OverconstrainedError") return listenTo(""); // It is not connected any more.
      throw error;
    }),
    audio.audioWorklet.addModule("/microphone.js"),
  ]);
  const track = stream.getAudioTracks()[0]!;
  const source = audio.createMediaStreamSource(stream);
  const tap = new AudioWorkletNode(audio, "microphone", {
    numberOfOutputs: 0,
    channelCount: 1,
    channelCountMode: "explicit",
  });
  source.connect(tap);
  const close = () => {
    source.disconnect();
    track.stop();
  };
  if (signal.aborted) close();
  signal.addEventListener("abort", close, { once: true });

  // Only a microphone that delivers is open.
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new DOMException("", "NotReadableError")), START_SECONDS * 1000);
    tap.port.onmessage = () => {
      clearTimeout(timer);
      tap.port.onmessage = null;
      resolve();
    };
  });

  let finish = () => {};
  const record: Microphone["record"] = (onSpeech) =>
    new Promise((resolve, reject) => {
      const pieces: Float32Array[] = [];
      const follow = followSpeech();
      let startedAt = -1;
      let loudest = 0;
      let isMuted = false;

      const soFar = () => toWav(pieces.slice(Math.max(0, startedAt)), audio.sampleRate);
      const end = () => {
        tap.port.onmessage = null;
        track.onended = null;
        finish = () => {};
        signal.removeEventListener("abort", onAbort);
        onLevel(0);
      };
      finish = () => {
        end();
        resolve(loudest < AUDIBLE ? null : { recording: soFar(), isSpeech: startedAt >= 0 });
      };
      const fail = (reason: unknown) => {
        end();
        reject(reason);
      };
      const onAbort = () => fail(signal.reason);
      if (signal.aborted) return onAbort();
      signal.addEventListener("abort", onAbort, { once: true });
      track.onended = () => fail(new DOMException("", "NotFoundError")); // It was unplugged.

      tap.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
        const seconds = data.length / audio.sampleRate;
        const level = volumeOf(data);
        pieces.push(data);
        loudest = Math.max(loudest, level);
        onLevel(Math.min(1, Math.sqrt(level) * 2.2));

        const speech = follow(level, seconds);
        if (speech === "waiting") {
          const waited = pieces.length * seconds;
          if (!isMuted && waited > MUTED_SECONDS && loudest < MUTED) {
            isMuted = true;
            onMuted();
          }
          if (waited > GIVE_UP_SECONDS) finish();
          return;
        }
        if (startedAt < 0) startedAt = Math.max(0, pieces.length - Math.ceil(LEAD_SECONDS / seconds));
        if (speech === "finished" || (pieces.length - startedAt) * seconds > MAX_SECONDS) finish();
        else onSpeech(soFar);
      };
    });

  return { id: track.getSettings().deviceId ?? "", name: track.label, record, finish: () => finish(), close };
}

/** Without an id, it is the one that the computer uses by default. */
const listenTo = (id: string) =>
  navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: id ? { exact: id } : undefined,
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });

/** The microphones of this computer. Browsers tell their names only after the user has allowed one. */
export async function listMicrophones(): Promise<MicrophoneInfo[]> {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter(({ kind, label, deviceId }) => kind === "audioinput" && label && deviceId !== "communications")
    .map(({ deviceId, label }) => ({ id: deviceId, name: label }));
}
