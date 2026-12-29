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

/** The cooler has room for three in each bay again. */
export const useWidest = () => useMedia("(min-width: 1600px)");
