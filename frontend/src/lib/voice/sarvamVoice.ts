import { api } from "../api";
import { openAudio, volumeOf, type EngineOptions, type VoiceEngine } from "./engine";
import { openMicrophone, type Microphone } from "./microphone";

const FIRST_WORDS_MS = 700;
const MORE_WORDS_MS = 1200;

export const canUseMicrophone = () => Boolean(navigator.mediaDevices?.getUserMedia) && "AudioWorkletNode" in window;

/** Sarvam, through our backend: it has the key. */
export function sarvamVoice(options: EngineOptions & { microphoneId: string }): VoiceEngine {
  const { signal, microphoneId, onLevel, onListening, onSpoken, onWords } = options;
  let microphone: Microphone | undefined;

  const read = async (recording: Blob, path: "/voice/listen" | "/voice/preview") =>
    (await api<{ text: string }>(path, { method: "POST", body: recording, signal })).text;

  /** Shows the words while they are spoken: what is recorded so far is read every second. */
  function liveWords() {
    let next = 0;
    let isReading = false;
    let isOver = false;
    return {
      update(soFar: () => Blob) {
        next ||= Date.now() + FIRST_WORDS_MS;
        if (isReading || Date.now() < next) return;
        isReading = true;
        read(soFar(), "/voice/preview")
          .then((text) => text && !isOver && onWords(text))
          .catch(() => (isOver = true)) // The sentence itself is still read at the end.
          .finally(() => {
            isReading = isOver; // After a failure it asks no more.
            next = Date.now() + MORE_WORDS_MS;
          });
      },
      stop: () => (isOver = true),
    };
  }

  return {
    async listen() {
      microphone ??= await openMicrophone(microphoneId, options);
      // A cough or a door has no words. Then it goes on listening.
      for (let tries = 0; tries < 3; tries++) {
        onListening(microphone);
        const words = liveWords();
        const take = await microphone.record(words.update);
        words.stop();
        if (!take) return "";
        onSpoken();
        const text = await read(take.recording, "/voice/listen");
        onWords(text);
        if (text || !take.isSpeech) return text;
      }
      return "";
    },

    finish: () => microphone?.finish(),

    async speak(text) {
      const response = await fetch("/api/voice/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal,
      });
      if (!response.ok) throw new Error("No voice");
      const audio = openAudio();
      const sound = await audio.decodeAudioData(await response.arrayBuffer());
      signal.throwIfAborted();
      await play(audio, sound);
    },
  };

  function play(audio: AudioContext, sound: AudioBuffer): Promise<void> {
    const source = audio.createBufferSource();
    source.buffer = sound;
    const meter = audio.createAnalyser();
    source.connect(meter).connect(audio.destination);
    const samples = new Float32Array(meter.fftSize);
    return new Promise((resolve, reject) => {
      const timer = setInterval(() => {
        meter.getFloatTimeDomainData(samples);
        onLevel(Math.min(1, volumeOf(samples) * 5));
      }, 50);
      const onAbort = () => {
        source.stop();
        reject(signal.reason);
      };
      signal.addEventListener("abort", onAbort, { once: true });
      source.onended = () => {
        clearInterval(timer);
        signal.removeEventListener("abort", onAbort);
        onLevel(0);
        resolve();
      };
      source.start();
    });
  }
}
