import { useEffect, useMemo, useRef, useState } from "react";
import { FlatBread } from "./FlatBread";
import type { Camera, Scene } from "./renderer";
import { printStill, surface } from "./shared";

/** One drawn picture, made the first time it comes near the screen and again if its box changes. */
export function Still({ scene, camera, label, className }: { scene: Scene; camera: (aspect: number) => Camera; label: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flat, setFlat] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let near = false;
    let gone = false;
    let drawn = 0;
    const draw = async () => {
      if (!near) return;
      await surface("still").ready;
      if (gone) return;
      const r = el.getBoundingClientRect();
      if (r.width < 40 || r.height < 40 || drawn === r.width * 1e4 + r.height) return;
      drawn = r.width * 1e4 + r.height;
      if (printStill(el, scene, camera(r.width / r.height))) el.dataset.ready = "";
      else setFlat({ w: r.width, h: r.height });
    };
    const see = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near = true;
        see.disconnect();
        void draw();
      },
      { rootMargin: "400px" },
    );
    see.observe(el);
    const watch = new ResizeObserver(() => void draw());
    watch.observe(el);
    return () => {
      gone = true;
      see.disconnect();
      watch.disconnect();
    };
  }, [scene, camera]);

  const flatCamera = useMemo(() => (flat ? camera(flat.w / flat.h) : null), [flat, camera]);
  return (
    <div className={`ab-still ${className ?? ""}`} role="img" aria-label={label}>
      {flat && flatCamera ? <FlatBread scene={scene} camera={flatCamera} width={flat.w} height={flat.h} /> : <canvas ref={canvas} />}
    </div>
  );
}
