import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Single horizontally scrolling row for category chips, filter tabs, or sub-navigation.
 * Keeps controls on one clean line without ragged wrapping on 390px viewports.
 */
export function ScrollRow({
  children,
  label,
  activeKey,
  fadeBg = "var(--dist-page)",
  className = "",
}: {
  children: ReactNode;
  label: string;
  activeKey?: string | number | null;
  fadeBg?: string;
  className?: string;
}) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [fade, setFade] = useState({ start: false, end: false });

  const measure = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const next = { start: el.scrollLeft > 2, end: max - el.scrollLeft > 2 };
    setFade((prev) => (prev.start === next.start && prev.end === next.end ? prev : next));
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro?.disconnect();
    };
  }, [measure]);

  useLayoutEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>(
      '[aria-pressed="true"], [aria-selected="true"], [aria-current="page"], [data-active="true"]',
    );
    if (!active) return;
    const left = active.offsetLeft;
    const right = left + active.offsetWidth;
    if (left < el.scrollLeft || right > el.scrollLeft + el.clientWidth) {
      el.scrollLeft = Math.max(0, left - 16);
    }
    measure();
  }, [activeKey, measure]);

  return (
    <div
      className={`scroll-row-wrap ${className}`}
      data-fade-start={fade.start ? "true" : "false"}
      data-fade-end={fade.end ? "true" : "false"}
      style={{ "--scroll-fade-bg": fadeBg } as CSSProperties}
    >
      <div ref={scrollerRef} role="region" aria-label={label} className="scroll-row py-0.5">
        {children}
      </div>
    </div>
  );
}
