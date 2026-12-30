import { useState, type CSSProperties } from "react";
import { useInPlace } from "../../kit/useInPlace";
import { painting } from "./light";

const hidden: CSSProperties = { display: "none" };

/** After a dropped connection Safari keeps the failure for that file, whatever its # says. Only a new address goes back to the network, so each new ask has its own. */
const anew = (set: string, ask: number | undefined) =>
  ask ? set.replace(/(^\s*|,\s+)((?!data:)[^\s,]+)/g, (_, before: string, url: string) => `${before}${url}${url.includes("?") ? "&" : "?"}again=${ask}`) : set;

export function Painting({
  name,
  ask,
  alt = "",
  width,
  height,
  sizes = "100vw",
  priority,
  lazy = false,
  onReady,
  onFail,
  narrow,
}: {
  name: string;
  /** Counts the times it was asked for again after the kit gave up on it. */
  ask?: number;
  alt?: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: "high" | "low";
  lazy?: boolean;
  /** Runs once the picture can be shown without a blank frame. */
  onReady?: () => void;
  /** Runs each time it fails to arrive. The kit asks again a few times. */
  onFail?: () => void;
  /** The crop for phones and small tablets, where the wide one would cut things in half. */
  narrow?: string;
}) {
  const { src, srcSets } = painting(name);
  // A picture that never comes leaves the room behind it, not its description lettered over the headline.
  const [missing, setMissing] = useState(false);
  const img = useInPlace(src && anew(src, ask));
  // The painted skies have no drawn version: Sky draws its own underneath.
  if (!src) return null;
  return (
    <picture style={{ display: "contents" }}>
      {narrow &&
        painting(narrow).srcSets.map((s) => (
          <source key={`narrow-${s.type}`} style={hidden} type={s.type} srcSet={s.srcSet} sizes={sizes} media="(max-width: 899px)" />
        ))}
      {srcSets.map((s) => (
        <source key={s.type} style={hidden} type={s.type} srcSet={anew(s.srcSet, ask)} sizes={sizes} />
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
        style={missing ? hidden : undefined}
        onError={() => {
          setMissing(true);
          onFail?.();
        }}
        onLoad={(e) => {
          setMissing(false);
          if (onReady) void e.currentTarget.decode().then(onReady, onReady);
        }}
      />
    </picture>
  );
}
