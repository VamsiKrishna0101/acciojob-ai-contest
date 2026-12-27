import { pool } from "../db/client.js";
import * as voiceService from "./voice.service.js";

/** Tries the voice for real: Genie says a sentence, and then listens to itself. npm run voice:check */
const SENTENCE = "Mysore Masala Dosa, ₹272. Order kar doon?";

try {
  if (voiceService.isReady()) {
    const heard = await voiceService.listen(await voiceService.speak(SENTENCE), "mp3");
    console.log(`Voice:          Sarvam works. It said "${SENTENCE}" and heard "${heard}"`);
  } else {
    console.log("Voice:          your browser's own. For Indian voices, add SARVAM_API_KEY to .env");
  }
} catch {
  console.log("Voice:          your browser's own, because Sarvam did not work. The reason is above.");
} finally {
  await pool.end();
}
