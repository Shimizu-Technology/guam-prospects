import { useSyncExternalStore } from "react";

const NARROW = "(max-width: 699px)";
const watch = (tell: () => void) => {
  const media = window.matchMedia(NARROW);
  media.addEventListener("change", tell);
  return () => media.removeEventListener("change", tell);
};

/** Whether the page is one column wide, for a drawing that has to be lettered bigger there. */
export const usePhone = () => useSyncExternalStore(watch, () => window.matchMedia(NARROW).matches);
