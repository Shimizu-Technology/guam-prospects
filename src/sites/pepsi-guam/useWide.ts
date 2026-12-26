import { useCallback, useSyncExternalStore } from "react";

function useMedia(query: string): boolean {
  const watch = useCallback(
    (tell: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", tell);
      return () => media.removeEventListener("change", tell);
    },
    [query],
  );
  return useSyncExternalStore(watch, () => window.matchMedia(query).matches);
}

/** True where the counter is drawn wide. The switch sits below the picture there, so it comes after it for the keyboard too. */
export const useWide = () => useMedia("(min-width: 1024px)");

/** Tablets, where the names stand above the cut counter so a tap and its pour are on one screen. */
export const useTablet = () => useMedia("(min-width: 700px) and (max-width: 1023px)");
