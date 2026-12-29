import { screenHeight } from "../../../screenHeight";
import { useId, useLayoutEffect, useMemo, useRef } from "react";
import { ISLANDS, smoothPath } from "../geo/guam";
import type { DeliveryRouteConfig } from "../types";

const VIEW_W = 210;
const VIEW_H = 250;
const SAMPLES = 240;
const TRUCK_W = 46;
const TRUCK_H = 26;

/** Motion only when the visitor allows it and the screen is tall enough to watch it. */
function motionAllowed(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return screenHeight() >= 560 && typeof IntersectionObserver !== "undefined";
}

/** Side view of the delivery truck: white box, brand stripes, accent flame. Faces right. */
function TruckGlyph() {
  return (
    <svg viewBox="0 0 46 26" width={TRUCK_W} height={TRUCK_H} aria-hidden="true" focusable="false">
      <ellipse cx="23" cy="24.6" rx="20" ry="1.2" fill="#000" opacity="0.35" />
      <rect x="1" y="3" width="29" height="17" rx="1.2" fill="#ffffff" />
      <rect x="1" y="3" width="29" height="1.6" rx="0.8" fill="#d9dde3" />
      <g fill="var(--d-brand)">
        <rect x="6" y="9" width="2" height="7" rx="0.6" />
        <rect x="9" y="9" width="2" height="7" rx="0.6" />
        <rect x="12" y="13.2" width="7" height="1.4" rx="0.6" />
        <rect x="12" y="15.6" width="9" height="1.4" rx="0.6" />
      </g>
      <path d="M12.5 8.8c3-.6 5.2 0 6.6 1.6-1.8-.5-3.6-.3-5 .8l-1.6-2.4z" fill="var(--d-accent)" />
      <path d="M31 8h7.2c1.1 0 2 .6 2.5 1.6L44 16v4H31z" fill="#ffffff" />
      <path d="M33 9.6h4.8c.6 0 1.1.3 1.4.9l1.6 3.3H33z" fill="#2b3442" />
      <rect x="1" y="19.4" width="43" height="2.4" fill="#2b3442" />
      <circle cx="9" cy="21.6" r="3" fill="#1b1f27" />
      <circle cx="9" cy="21.6" r="1.1" fill="#c9ced6" />
      <circle cx="36" cy="21.6" r="3" fill="#1b1f27" />
      <circle cx="36" cy="21.6" r="1.1" fill="#c9ced6" />
      <rect x="42.6" y="16.4" width="1.6" height="1.4" rx="0.4" fill="#f5b041" />
    </svg>
  );
}

/**
 * Signature moment: the delivery route drawn across the island as the visitor scrolls,
 * with the truck driving it. The still version (reduced motion, short screens, no JS
 * measurements) is the finished route with every stop reached.
 */
export function DeliveryRoute({ config }: { config: DeliveryRouteConfig }) {
  const geo = ISLANDS[config.island];
  const headingId = useId();
  const figureRef = useRef<HTMLDivElement | null>(null);
  const routeRef = useRef<SVGPathElement | null>(null);
  const truckRef = useRef<HTMLDivElement | null>(null);
  const stopRefs = useRef<(HTMLLIElement | null)[]>([]);
  const pinRefs = useRef<(SVGGElement | null)[]>([]);

  const points = useMemo(
    () => config.waypoints.map((key) => geo.places[key]).filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [config.waypoints, geo.places],
  );
  const routeD = useMemo(() => smoothPath(points), [points]);
  const stopPoints = useMemo(
    () => config.stops.map((stop) => geo.places[stop.place]).filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [config.stops, geo.places],
  );
  const labelKeys = useMemo(() => {
    const stopPlaces = new Set(config.stops.map((s) => s.place));
    return config.waypoints.filter((key) => !stopPlaces.has(key) && geo.places[key]);
  }, [config.stops, config.waypoints, geo.places]);

  useLayoutEffect(() => {
    const figure = figureRef.current;
    const route = routeRef.current;
    const truck = truckRef.current;
    if (!figure || !route || !truck) return;

    const length = route.getTotalLength();
    const samples: { x: number; y: number }[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const pt = route.getPointAtLength((length * i) / SAMPLES);
      samples.push({ x: pt.x, y: pt.y });
    }
    // Where along the route each stop sits (0..1), from the nearest sample.
    const stopAt = stopPoints.map((sp) => {
      let best = 0;
      let bestDist = Infinity;
      samples.forEach((s, i) => {
        const d = (s.x - sp.x) ** 2 + (s.y - sp.y) ** 2;
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best / SAMPLES;
    });

    route.style.strokeDasharray = `${length}`;
    let scale = figure.clientWidth / VIEW_W;
    let lastReached = -1;
    let lastProgress = -1;

    function apply(progress: number) {
      if (!route || !truck) return;
      if (Math.abs(progress - lastProgress) < 0.0005) return;
      lastProgress = progress;
      route.style.strokeDashoffset = `${length * (1 - progress)}`;

      const i = Math.min(SAMPLES, Math.round(progress * SAMPLES));
      const origin = { x: 0, y: 0 };
      const here = samples[i] ?? origin;
      const ahead = samples[Math.min(SAMPLES, i + 3)] ?? here;
      const behind = samples[Math.max(0, i - 3)] ?? here;
      const heading = ahead.x - behind.x;
      const flip = heading < -0.4 ? -1 : 1;
      const x = here.x * scale - TRUCK_W / 2;
      // Ride well above the line so the stop pins and their labels stay readable underneath.
      const y = here.y * scale - TRUCK_H - 14;
      truck.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${flip})`;

      let reached = -1;
      stopAt.forEach((at, idx) => {
        if (progress >= at - 0.004) reached = idx;
      });
      if (reached !== lastReached) {
        lastReached = reached;
        stopRefs.current.forEach((el, idx) => el?.setAttribute("data-reached", idx <= reached ? "true" : "false"));
        pinRefs.current.forEach((el, idx) => el?.setAttribute("data-reached", idx <= reached ? "true" : "false"));
      }
    }

    // The figure resizes with the viewport (and once fonts settle the column widths).
    const ro =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            scale = figure.clientWidth / VIEW_W;
            const keep = lastProgress;
            lastProgress = -1;
            apply(keep < 0 ? 1 : keep);
          });
    ro?.observe(figure);

    if (!motionAllowed()) {
      apply(1);
      return () => ro?.disconnect();
    }

    function progressFromScroll(): number {
      const rect = figure!.getBoundingClientRect();
      const vh = screenHeight();
      const distance = rect.height + vh * 0.3;
      return Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / distance));
    }

    apply(progressFromScroll());

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        apply(progressFromScroll());
      });
    };
    const onResize = () => onScroll();

    let listening = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !listening) {
          listening = true;
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
        } else if (!entry?.isIntersecting && listening) {
          listening = false;
          window.removeEventListener("scroll", onScroll);
          apply(progressFromScroll());
        }
      },
      { rootMargin: "20% 0px 20% 0px" },
    );
    io.observe(figure);
    window.addEventListener("resize", onResize);

    return () => {
      io.disconnect();
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [routeD, stopPoints]);

  return (
    <section
      aria-labelledby={headingId}
      className="on-dark relative overflow-hidden bg-brand-deep text-white"
    >
      <div className="grain pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div className="wrap relative grid grid-cols-1 gap-x-14 gap-y-10 py-[var(--space)] lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div className="lg:col-span-5 lg:row-start-1">
          <p className="eyebrow text-signal">{config.eyebrow}</p>
          <h2 id={headingId} className="display display-lg mt-4">
            {config.heading}
          </h2>
          <p className="lede mt-5 max-w-md text-white/80">{config.lede}</p>
        </div>

        <figure className="m-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1 lg:self-center">
          <div className="mb-3 flex items-baseline justify-end gap-4 sm:justify-between">
            {config.mapLabel ? <span className="eyebrow hidden text-white/60 sm:inline">{config.mapLabel}</span> : <span />}
            {config.offMapNote ? (
              <span className="eyebrow text-right text-white/60">
                <span aria-hidden="true">↑ </span>
                {config.offMapNote}
              </span>
            ) : null}
          </div>
          <div
            ref={figureRef}
            className="relative mx-auto w-full max-w-[540px]"
            style={{ aspectRatio: `${VIEW_W} / ${VIEW_H}` }}
          >
            <svg
              viewBox={geo.viewBox}
              className="absolute inset-0 h-full w-full overflow-visible"
              role="img"
              aria-label={`Map of ${geo.name} showing an illustrative delivery route from ${config.stops
                .map((s) => s.label)
                .join(" to ")}.`}
            >
              <path d={geo.outline} fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.42)" strokeWidth="0.9" strokeLinejoin="round" />
              {geo.islets.map((d) => (
                <path key={d} d={d} fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.42)" strokeWidth="0.7" />
              ))}

              {/* The road, then the driven part drawn on top */}
              <path d={routeD} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="2 2.4" strokeLinecap="round" />
              <path
                ref={routeRef}
                d={routeD}
                fill="none"
                stroke="var(--d-accent)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {labelKeys.map((key) => {
                const p = geo.places[key];
                if (!p) return null;
                return (
                  <g key={key}>
                    <circle cx={p.x} cy={p.y} r="1.5" fill="#ffffff" opacity="0.75" />
                    {p.label && key !== "tumon" ? (
                      <text
                        x={p.x + p.dx}
                        y={p.y + p.dy}
                        textAnchor={p.anchor}
                        fill="rgba(255,255,255,0.72)"
                        style={{ font: "500 6.2px var(--d-font-mono)", letterSpacing: "0.06em" }}
                      >
                        {p.label.toUpperCase()}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              {config.stops.map((stop, idx) => {
                const p = geo.places[stop.place];
                if (!p) return null;
                return (
                  <g
                    key={stop.id}
                    ref={(el) => {
                      pinRefs.current[idx] = el;
                    }}
                    data-reached="true"
                    className="group"
                  >
                    <circle cx={p.x} cy={p.y} r="6.2" className="fill-brand-deep stroke-white group-data-[reached=true]:fill-[var(--d-accent)]" strokeWidth="1.1" />
                    <text
                      x={p.x}
                      y={p.y + 2.3}
                      textAnchor="middle"
                      fill="#ffffff"
                      style={{ font: "600 6.6px var(--d-font-mono)" }}
                    >
                      {idx + 1}
                    </text>
                    {idx === config.stops.length - 1 && p.label ? (
                      <text
                        x={p.x + p.dx}
                        y={p.y + p.dy + 3}
                        textAnchor={p.anchor}
                        fill="rgba(255,255,255,0.72)"
                        style={{ font: "500 6.2px var(--d-font-mono)", letterSpacing: "0.06em" }}
                      >
                        {p.label.toUpperCase()}
                      </text>
                    ) : null}
                  </g>
                );
              })}

              <text x="200" y="14" textAnchor="end" fill="rgba(255,255,255,0.6)" style={{ font: "500 7px var(--d-font-mono)" }}>
                N ↑
              </text>
            </svg>

            <div
              ref={truckRef}
              className="route-truck pointer-events-none absolute left-0 top-0"
              aria-hidden="true"
            >
              <TruckGlyph />
            </div>
          </div>
          <figcaption className="mt-3 font-mono text-[11px] tracking-[0.04em] text-white/55">
            Route drawn for illustration. Coastline: U.S. Census Bureau TIGER/Line.
          </figcaption>
        </figure>

        <ol className="border-t border-white/20 lg:col-span-5 lg:row-start-2">
          {config.stops.map((stop, idx) => (
            <li
              key={stop.id}
              ref={(el) => {
                stopRefs.current[idx] = el;
              }}
              data-reached="true"
              className="route-stop grid grid-cols-[2.25rem_1fr] gap-3 border-b border-white/15 py-4"
            >
              <span className="mono pt-0.5 text-[15px] text-accent">{String(idx + 1).padStart(2, "0")}</span>
              <span>
                <span className="display block text-[1.45rem]">{stop.label}</span>
                <span className="mt-1 block text-[15px] leading-snug text-white/75">{stop.detail}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
