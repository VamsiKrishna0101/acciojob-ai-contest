import { pool } from "../db/client.js";
import { isReady } from "./voice.service.js";
import { tryVoice } from "./voice.try.js";

/** Tries the voice for real: Genie says a sentence, and then listens to itself. npm run voice:check */
const SENTENCE = "Mysore Masala Dosa, ₹272. Order kar doon?";

try {
  if (isReady()) {
    console.log(`Voice:          Sarvam works. It said "${SENTENCE}" and heard "${await tryVoice(SENTENCE)}"`);
  } else {
    console.log("Voice:          your browser's own. For Indian voices, add SARVAM_API_KEY to .env");
  }
} catch {
  console.log("Voice:          your browser's own, because Sarvam did not work. The reason is above.");
} finally {
  await pool.end();
}
