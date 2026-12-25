import { createApp } from "./app.js";
import { env } from "./env.js";
import { startSimulator } from "./orders/order.simulator.js";

createApp().listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Twiggy backend listening on port ${env.PORT}`);
  startSimulator();
});
