import { useSyncExternalStore } from "react";

const query = "(max-width: 1023px)"; // Below Tailwind's lg.

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** True where there is no room for the food next to the chat. Only for what CSS can't do, such as another place in the page. */
export const useIsPhone = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
