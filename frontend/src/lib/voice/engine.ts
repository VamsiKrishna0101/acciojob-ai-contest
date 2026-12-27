/** Two engines do the same job: Sarvam's voices, and the ones in the browser as a spare. */
export interface VoiceEngine {
  /** Waits until the user has finished a sentence. Empty if there was none. */
  listen: () => Promise<string>;
  /** Resolves when it has been said. */
  speak: (text: string) => Promise<void>;
}

/** An engine lives for one conversation. When `signal` aborts, it stops at once and lets go of the microphone. */
export interface EngineOptions {
  signal: AbortSignal;
  /** How loud it is now, from 0 to 1. */
  onLevel: (level: number) => void;
  /** The user has finished, and the words are on their way. */
  onSpoken: () => void;
}

let context: AudioContext | undefined;

/** Call it in a click first: browsers allow no sound before one. */
export function openAudio(): AudioContext {
  context ??= new AudioContext();
  void context.resume();
  return context;
}

export function volumeOf(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}
