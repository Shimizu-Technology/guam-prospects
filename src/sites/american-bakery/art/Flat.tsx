import { useEffect, useMemo, useRef, useState } from "react";
import type { Line, Size } from "./board";
import { stageCamera } from "./camera";
import { FlatBread } from "./FlatBread";
import { SCENES, type SceneName } from "./groupScenes";
import { loafScene } from "./loafScene";

/** The opening as a plain drawing. */
export function FlatStage({ stop, size, lines }: { stop: number; size: Size; lines: Line[] }) {
  const view = useMemo(() => loafScene(stop), [stop]);
  return <FlatBread scene={view.scene} camera={stageCamera(stop, view, size.w, size.h, lines)} width={size.w} height={size.h} />;
}

/** One smaller picture as a plain drawing, fitted to its box. */
export function FlatStill({ name }: { name: SceneName }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const picture = useMemo(() => SCENES[name](), [name]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={box} className="ab-flat">
      {size && size.w > 40 && size.h > 40 && <FlatBread scene={picture.scene} camera={picture.camera(size.w / size.h)} width={size.w} height={size.h} />}
    </div>
  );
}
