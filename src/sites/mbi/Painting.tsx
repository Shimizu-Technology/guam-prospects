import type { CSSProperties } from "react";
import { painting } from "./light";

const hidden: CSSProperties = { display: "none" };

export function Painting({
  name,
  alt = "",
  width,
  height,
  sizes = "100vw",
  priority,
  lazy = false,
  opacity,
  onReady,
}: {
  name: string;
  alt?: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: "high" | "low";
  lazy?: boolean;
  opacity?: number;
  /** Runs once the picture can be shown without a blank frame. */
  onReady?: () => void;
}) {
  const { src, srcSets } = painting(name);
  // The brush marks over the sky have no drawn version.
  if (!src) return null;
  return (
    <picture style={{ display: "contents" }}>
      {srcSets.map((s) => (
        <source key={s.type} style={hidden} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        src={src}
        alt={alt}
        aria-hidden={alt === "" || undefined}
        width={width}
        height={height}
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={priority ?? "auto"}
        decoding="async"
        draggable={false}
        style={opacity === undefined ? undefined : { opacity }}
        // One that fails to arrive must not hold the rest of the day back.
        onError={onReady}
        onLoad={onReady && ((e) => void e.currentTarget.decode().then(onReady, onReady))}
      />
    </picture>
  );
}
