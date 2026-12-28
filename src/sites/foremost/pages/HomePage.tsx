import { useEffect, useState } from "react";
import { Halves } from "./Halves";
import { HideMap } from "./HideMap";

let opened = false;
/** The milk is on the first screen from here up, so its picture comes at once. */
const WIDE = "(min-width: 640px)";

/**
 * The whole page paints at once. On a slow phone the pictures further down wait until the type and
 * the cow are in, or until the visitor scrolls, so the opening gets the connection to itself.
 */
export function HomePage() {
  const [pictures, setPictures] = useState(() => opened || window.matchMedia(WIDE).matches);
  useEffect(() => {
    if (pictures) return;
    let timer = 0;
    const next = () => {
      opened = true;
      setPictures(true);
    };
    const cow = document.querySelector<HTMLImageElement>(".hide-cow img");
    void Promise.allSettled([document.fonts.ready, cow?.decode()]).then(() => {
      timer = window.setTimeout(next, 150);
    });
    const late = window.setTimeout(next, 4000);
    window.addEventListener("scroll", next, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(late);
      window.removeEventListener("scroll", next);
    };
  }, [pictures]);
  return (
    <>
      <HideMap />
      <Halves pictures={pictures} />
    </>
  );
}
