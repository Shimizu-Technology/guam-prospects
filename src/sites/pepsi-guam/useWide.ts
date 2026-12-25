import { useSyncExternalStore } from "react";

const query = "(min-width: 1024px)";
const watch = (tell: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", tell);
  return () => media.removeEventListener("change", tell);
};

/** True where the counter is drawn wide. The switch sits below the picture there, so it comes after it for the keyboard too. */
export const useWide = () => useSyncExternalStore(watch, () => window.matchMedia(query).matches);
