import { lazy, Suspense, useEffect, useState } from "react";
import { HideMap } from "./HideMap";

const Halves = lazy(() => import("./Halves").then((m) => ({ default: m.Halves })));

let shown = false;

/**
 * On a slow phone the opening gets the connection to itself: the products start loading once the
 * type and the cow are in, or as soon as the visitor scrolls. Coming back to this page, they're
 * there at once.
 */
export function HomePage() {
  const [opened, setOpened] = useState(shown);
  useEffect(() => {
    if (opened) return;
    let timer = 0;
    const next = () => {
      shown = true;
      setOpened(true);
    };
    const cow = document.querySelector<HTMLImageElement>(".hide-cow img");
    void Promise.allSettled([document.fonts.ready, cow?.decode()]).then(() => {
      timer = window.setTimeout(next, 250);
    });
    const late = window.setTimeout(next, 4000);
    window.addEventListener("scroll", next, { once: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(late);
      window.removeEventListener("scroll", next);
    };
  }, [opened]);
  const wait = <div className="halves-wait" />;
  return (
    <>
      <HideMap />
      {opened ? (
        <Suspense fallback={wait}>
          <Halves />
        </Suspense>
      ) : (
        wait
      )}
    </>
  );
}
