import { createApp } from "./app.js";
import { env } from "./env.js";

createApp().listen(env.PORT, (error) => {
  if (error) throw error;
  console.log(`Twiggy backend listening on port ${env.PORT}`);
});
