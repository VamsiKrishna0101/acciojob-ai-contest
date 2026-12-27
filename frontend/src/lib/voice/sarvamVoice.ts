import { api } from "../api";
import { openAudio, volumeOf, type EngineOptions, type VoiceEngine } from "./engine";
import { openMicrophone, type Microphone } from "./microphone";

export const canUseMicrophone = () => Boolean(navigator.mediaDevices?.getUserMedia) && "AudioWorkletNode" in window;

/** Sarvam, through our backend: it has the key. */
export function sarvamVoice({ signal, onLevel, onSpoken }: EngineOptions): VoiceEngine {
  let microphone: Promise<Microphone> | undefined;

  return {
    async listen() {
      microphone ??= openMicrophone(signal, onLevel);
      const recording = await (await microphone).record();
      if (!recording) return "";
      onSpoken();
      return (await api<{ text: string }>("/voice/listen", { method: "POST", body: recording, signal })).text;
    },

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
