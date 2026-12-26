import { lazy, Suspense, type ComponentProps } from "react";
import type { Cutout as Pack } from "./Cutout";

/** The outlines are the heaviest part of a page, so the words around them don't wait. */
const Outlined = lazy(() => import("./Cutout").then((m) => ({ default: m.Cutout })));
export const Cutout = (props: ComponentProps<typeof Pack>) => (
  <Suspense fallback={null}>
    <Outlined {...props} />
  </Suspense>
);
