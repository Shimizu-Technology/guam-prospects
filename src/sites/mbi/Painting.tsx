import { useState, type CSSProperties } from "react";
import { useInPlace } from "../../kit/useInPlace";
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
  narrow,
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
  /** The crop for phones and small tablets, where the wide one would cut things in half. */
  narrow?: string;
}) {
  const { src, srcSets } = painting(name);
  // A picture that never comes leaves the room behind it, not its description lettered over the headline.
  const [missing, setMissing] = useState(false);
  const img = useInPlace(src);
  // The painted skies have no drawn version: Sky draws its own underneath.
  if (!src) return null;
  return (
    <picture style={{ display: "contents" }}>
      {narrow &&
        painting(narrow).srcSets.map((s) => (
          <source key={`narrow-${s.type}`} style={hidden} type={s.type} srcSet={s.srcSet} sizes={sizes} media="(max-width: 899px)" />
        ))}
      {srcSets.map((s) => (
        <source key={s.type} style={hidden} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        ref={img}
        alt={alt}
        aria-hidden={alt === "" || undefined}
        width={width}
        height={height}
        loading={lazy ? "lazy" : "eager"}
        fetchPriority={priority ?? "auto"}
        decoding="async"
        draggable={false}
        style={missing ? { opacity: 0 } : opacity === undefined ? undefined : { opacity }}
        // One that fails to arrive must not hold the rest of the day back.
        onError={() => {
          setMissing(true);
          onReady?.();
        }}
        onLoad={(e) => {
          setMissing(false);
          if (onReady) void e.currentTarget.decode().then(onReady, onReady);
        }}
      />
    </picture>
  );
}
