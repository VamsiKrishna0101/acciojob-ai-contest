export type Speech = "waiting" | "speaking" | "finished";

const PAUSE_SECONDS = 1.1; // Longer than a breath, so "kuch teekha... under 300" stays one sentence.
const ROOM_SECONDS = 3;
/** Many microphones begin with a moment of nothing. After that, nothing is a quiet room: some laptops take out all noise. */
const START_SECONDS = 0.4;
/** Even a weak laptop microphone is louder than the first when somebody speaks. Above the second it is always speech. */
const LIMITS = [0.004, 0.08] as const;

/**
 * Tells when a sentence starts and ends, from how loud each piece of sound is. The quietest
 * moment of the last seconds is the room: a fan, a street. Speech is clearly louder than that.
 */
export function followSpeech(): (level: number, seconds: number) => Speech {
  const recent: number[] = [];
  let nothing = 0;
  let loudInARow = 0;
  let quiet = 0;
  let speech: Speech = "waiting";

  return (level, seconds) => {
    if (level === 0) nothing += seconds;
    if (level > 0 || nothing > START_SECONDS) recent.push(level);
    if (recent.length * seconds > ROOM_SECONDS) recent.shift();
    const limit = Math.min(LIMITS[1], Math.max(LIMITS[0], Math.min(...recent) * 3));

    if (speech === "waiting") {
      loudInARow = level > limit ? loudInARow + 1 : 0;
      if (loudInARow === 3) speech = "speaking"; // A click or a knock is shorter.
    } else {
      quiet = level > limit * 0.7 ? 0 : quiet + seconds;
      if (quiet > PAUSE_SECONDS) speech = "finished";
    }
    return speech;
  };
}
