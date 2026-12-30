import { useEffect, useRef, useState } from "react";

/** Whether the photo inside an element is up. False again if it fails, so what stands in for it can show. */
export function useArrived<T extends HTMLElement>() {
  const box = useRef<T>(null);
  const [here, setHere] = useState(false);
  useEffect(() => {
    const at = box.current;
    if (!at) return;
    const look = () => setHere(Boolean(at.querySelector("img")?.naturalWidth));
    look();
    // Neither event bubbles, so they're caught on the way down.
    at.addEventListener("load", look, true);
    at.addEventListener("error", look, true);
    return () => {
      at.removeEventListener("load", look, true);
      at.removeEventListener("error", look, true);
    };
  }, []);
  return [box, here] as const;
}
