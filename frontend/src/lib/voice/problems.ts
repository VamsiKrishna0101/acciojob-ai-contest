/** Why Genie can't listen, and what to do about it. The title is two short lines. */
export interface Problem {
  title: [string, string];
  text: string;
}

export const silence = (microphone?: string): Problem => ({
  title: ["Didn't", "hear you"],
  text: `No words arrived${microphone ? ` from ${shortName(microphone)}` : ""}. Come closer, or check that it isn't muted.`,
});

/** "Default - Microphone Array (Realtek(R) Audio)" is "Microphone Array". */
export const shortName = (microphone: string) => microphone.replace(/^Default - /, "").replace(/ \(.*$/, "");

/** Another voice service would not help with these. */
export const isAboutMicrophone = (error: unknown) =>
  error instanceof DOMException && ["NotAllowedError", "NotFoundError", "NotReadableError"].includes(error.name);

export function problemOf(error: unknown): Problem {
  const { name = "", message = "" } = error as Partial<DOMException>;
  if (name === "NotAllowedError" && !window.isSecureContext) {
    return { title: ["Mic is", "blocked"], text: "Browsers allow it only at localhost or an https address." };
  }
  if (name === "NotAllowedError" && /system/i.test(message)) {
    return {
      title: ["Mic is", "blocked"],
      text: "Your computer blocks it for this browser. Allow it in the privacy settings, under Microphone.",
    };
  }
  if (name === "NotAllowedError") {
    return {
      title: ["Mic is", "blocked"],
      text: "Click the icon next to the address of this page, allow the microphone, and try again.",
    };
  }
  if (name === "NotFoundError") {
    return { title: ["No mic", "found"], text: "Connect a microphone or a headset, and try again." };
  }
  if (name === "NotReadableError") {
    return { title: ["Mic is", "busy"], text: "Close other apps that use it, such as Zoom or Teams, and try again." };
  }
  return { title: ["Voice", "is down"], text: "Genie can't turn speech into words right now. You can type instead." };
}
