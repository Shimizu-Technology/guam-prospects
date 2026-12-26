import { lazy, Suspense, useState, type ComponentProps, type ComponentType } from "react";
import type { Cutout as Pack } from "./Cutout";

type Props = ComponentProps<typeof Pack>;
let loaded: ComponentType<Props> | undefined;
/** The outlines are the heaviest part of a page, so the words around them don't wait. */
const load = () =>
  import("./Cutout").then((m) => {
    loaded = m.Cutout;
    return { default: m.Cutout };
  });
/** From a tablet up, packs are on the first screen, so their outlines and pictures come at once. A slow phone gets its words first. */
const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches;
if (wide) void load().catch(() => {});
const Outlined = lazy(load);

export function Cutout({ now, ...props }: Props) {
  // Already here: drawn straight away. React holds anything lazy back for 300 ms.
  const [Drawn] = useState<ComponentType<Props>>(() => loaded ?? Outlined);
  return (
    <Suspense fallback={<span className={`cut ${props.className ?? ""}`} style={props.style} />}>
      <Drawn now={now && wide} {...props} />
    </Suspense>
  );
}
