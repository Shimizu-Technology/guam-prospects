import { lazy, Suspense, type ComponentProps } from "react";
import type { Cutout as Pack } from "./Cutout";

/** The outlines are the heaviest part of a page, so the words around them don't wait. */
const load = () => import("./Cutout");
// Asked for right away, not when the first pack is drawn, so a patch isn't left blank for long.
if (typeof window !== "undefined") void load().catch(() => {});
const Outlined = lazy(() => load().then((m) => ({ default: m.Cutout })));
export const Cutout = (props: ComponentProps<typeof Pack>) => (
  <Suspense fallback={<span className={`cut ${props.className ?? ""}`} style={props.style} />}>
    <Outlined {...props} />
  </Suspense>
);
