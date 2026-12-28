import { Component, lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { getPrivateImage } from "../../lib/privateAssets";
import { SLUG, type Group, type WellId } from "./data";
import { trays, TURNS, WIDE, type TrayName, type Turns } from "./layout";

const Traced = lazy(() => import("./Traced"));

/** If the simple version can't load either, leave clean steel rather than a broken page. */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * One of the pictures made by tools/ (see tools/README.md). Without the finished files, a build
 * shows the same picture traced to flat shapes, so the page is still complete.
 */
export function Art({
  phone,
  desktop,
  alt = "",
  sizes,
  priority = false,
  turns,
  className,
  style,
  onReady,
}: {
  phone?: string;
  desktop: string;
  alt?: string;
  sizes: string;
  priority?: boolean;
  turns?: Turns;
  className?: string;
  style?: CSSProperties;
  onReady?: () => void;
}) {
  const wide = getPrivateImage(SLUG, desktop);
  const tall = getPrivateImage(SLUG, phone);
  const src = (tall ?? wide)?.src;
  const img = useRef<HTMLImageElement>(null);
  // Safari fetches `src` before the image is in its <picture>, then fetches the right one too. Set in place, it loads one.
  useLayoutEffect(() => {
    if (src && img.current) img.current.src = src;
  }, [src]);
  if (!wide) {
    return (
      <Quiet>
        <Suspense fallback={null}>
          <Traced phone={phone} desktop={desktop} alt={alt} className={className} style={style} onReady={onReady} />
        </Suspense>
      </Quiet>
    );
  }
  return (
    <picture style={{ display: "contents" }}>
      {tall &&
        wide.srcSets.map((s) => (
          <source key={`w-${s.type}`} style={{ display: "none" }} media={turns ? TURNS[turns] : WIDE} type={s.type} srcSet={s.srcSet} sizes={sizes} />
        ))}
      {(tall ?? wide).srcSets.map((s) => (
        <source key={s.type} style={{ display: "none" }} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        ref={img}
        alt={alt}
        width={(tall ?? wide).width}
        height={(tall ?? wide).height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        // A picture as wide as the page is drawn along with it, so nobody sees the empty space where it goes.
        decoding={/\b100vw$/.test(sizes) ? "sync" : "async"}
        className={className}
        style={style}
        onLoad={onReady}
      />
    </picture>
  );
}

/** The food that stands for a group. */
export function GroupArt({ group, sizes }: { group: Group; sizes: string }) {
  return <Art desktop={`desktop-${group.art}`} sizes={sizes} className="group-art" />;
}

/** A stamped tray that sets the size of everything laid on it. Plain steel color shows until the drawing arrives, so text on it can always be read. */
export function Steel({
  phone,
  desktop,
  className = "",
  sizes,
  priority,
  turns,
  children,
}: {
  phone: TrayName;
  desktop: TrayName;
  className?: string;
  sizes: string;
  priority?: boolean;
  turns?: Turns;
  children: ReactNode;
}) {
  const [a, b] = [trays[phone], trays[desktop]];
  return (
    <div
      className={`steel ${turns ? `is-${turns}` : ""} ${className}`}
      style={
        {
          "--p-ratio": `${a.width} / ${a.height}`,
          "--d-ratio": `${b.width} / ${b.height}`,
          "--p-corner": `${(a.radius / a.width) * 100}cqw`,
          "--d-corner": `${(b.radius / b.width) * 100}cqw`,
        } as CSSProperties
      }
    >
      <Art phone={phone === desktop ? undefined : `${phone}-tray`} desktop={`${desktop}-tray`} sizes={sizes} priority={priority} turns={turns} className="steel-art" />
      {children}
    </div>
  );
}

/** How wide each compartment is drawn, so the browser fetches a picture that fits. */
const WELL_SIZES = {
  protein: "(min-width: 900px) 36vw, 58vw",
  vegetable: "(min-width: 900px) 24vw, 39vw",
  fruit: "(min-width: 900px) 27vw, 45vw",
  starch: "(min-width: 900px) 34vw, 52vw",
};

/** Food in one compartment. The next picture lands on top of the last one, so there is never a gap. */
export function Serving({ well, art, last, next }: { well: WellId; art: string; last?: string; next?: string }) {
  const [ready, setReady] = useState(false);
  const food = (name: string) => ({ phone: `phone-${name}`, desktop: `desktop-${name}`, sizes: WELL_SIZES[well], priority: true, turns: "early" as const });
  return (
    <>
      {next && next !== last && <Art {...food(next)} className="food" style={{ opacity: 0 }} />}
      {last && <Art {...food(last)} className="food" />}
      <Art {...food(art)} className={last ? `food food-lands${ready ? " is-ready" : ""}` : "food"} onReady={() => setReady(true)} />
    </>
  );
}
