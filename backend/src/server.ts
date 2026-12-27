import { createApp } from "./app.js";
import { env } from "./env.js";
import { startSimulator } from "./orders/order.simulator.js";
import { isReady } from "./voice/voice.service.js";
import { tryVoice } from "./voice/voice.try.js";

createApp().listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Twiggy backend listening on port ${env.PORT}`);
  startSimulator();
  if (isReady()) tryVoice("Namaste").catch(() => {}); // The reason is in the log.
});
