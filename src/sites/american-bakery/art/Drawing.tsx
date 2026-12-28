import { useEffect, useRef } from "react";
import type { Ctx } from "./solid";

/** A picture drawn at the size and sharpness of the screen it's on. `paint` must not change between renders. */
export function Drawing({ paint, label, className }: { paint: (c: Ctx, w: number, h: number) => void; label: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current;
    const c = el?.getContext("2d");
    if (!el || !c) return;
    const redraw = () => {
      const w = el.clientWidth, h = el.clientHeight, d = Math.min(3, window.devicePixelRatio || 1);
      if (!w || !h) return;
      el.width = Math.round(w * d);
      el.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
      paint(c, w, h);
    };
    const watch = new ResizeObserver(redraw);
    watch.observe(el);
    void document.fonts?.load('800 20px "Besley Variable"').then(redraw, () => undefined);
    return () => watch.disconnect();
  }, [paint]);
  return <canvas ref={canvas} className={className} role="img" aria-label={label} />;
}
