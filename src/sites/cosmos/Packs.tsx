import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { fitText } from "./fit";
import { acrossOf, packSize, photoOf, tagLines, tagSize } from "./photos";

/** The name on a plain shelf tag, for when there's no photo of what they mean. */
export function Tag({ name }: { name: string }) {
  const { w, h } = tagSize(name);
  const lines = tagLines(name);
  const size = lines.length > 1 ? 30 : 34;
  return (
    <svg className="cz-tag" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      <rect width={w} height={h} rx="4" fill="#fff" />
      <path d={`M0 ${h - 9}H${w}V${h - 4}a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4Z`} fill="var(--navy)" />
      {lines.map((line, i) => {
        const fit = fitText(line, w - 24, size, 100);
        return (
          <text key={line} x={w / 2} y={(h - 9) / 2 + size * 0.36 + (i - (lines.length - 1) / 2) * size * 1.02} textAnchor="middle" fill="var(--navy)" style={{ fontSize: fit.size, fontStretch: `${fit.stretch}%` }}>
            {line}
          </text>
        );
      })}
    </svg>
  );
}

/**
 * A real pack, photographed. Its name in small type holds the place until the photo is in, and stays if it never comes.
 * `drawing` is always what `drawingOf` says.
 * `wide` is how many pixels across it stands, so the file fits. Left out, it's the size it has on the wall.
 */
export function Pack({ name, drawing, wide, priority }: { name: string; drawing: string; wide?: number; priority?: boolean }) {
  const pack = useRef<HTMLSpanElement>(null);
  const photo = photoOf(drawing);
  useLayoutEffect(() => {
    const el = pack.current;
    const img = el?.querySelector("img");
    if (!el || !img) return;
    const put = () => el.setAttribute("data-in", "");
    if (img.complete && img.naturalWidth > 0) return put();
    const loaded = () => void img.decode().then(put, put);
    img.addEventListener("load", loaded);
    return () => img.removeEventListener("load", loaded);
  }, [photo]);
  const { w, h } = packSize(drawing, name);
  if (!photo)
    return (
      <span className="cz-pack" data-drawing="tag" data-in="" style={{ aspectRatio: `${w} / ${h}` }}>
        <Tag name={name} />
      </span>
    );
  const slim = h > w * 1.7;
  const fit = fitText(name, (slim ? h : w) * 0.86, 17, 100);
  return (
    <span key={photo} ref={pack} className="cz-pack" data-drawing={drawing} style={{ aspectRatio: `${w} / ${h}` } as CSSProperties}>
      <b className="cz-wait" data-slim={slim || undefined} aria-hidden="true" style={{ fontSize: fit.size, fontStretch: `${fit.stretch}%` }}>
        {name}
      </b>
      <SitePhoto slug="cosmos" name={photo} alt="" sizes={acrossOf(drawing, wide)} priority={priority} />
    </span>
  );
}

/** A phone number standing on a shelf of the wall. */
export function NumberShelf({ text }: { text: string }) {
  const { size, stretch, length } = fitText(text, 612, 76);
  return (
    <svg viewBox="0 0 620 114" aria-hidden="true" focusable="false">
      <text x="310" y="68" textAnchor="middle" fill="currentColor" textLength={length} style={{ fontSize: size, fontStretch: `${stretch}%` }}>
        {text}
      </text>
      <path d="M0 102H620V106H0Z" fill="#6d7cc4" />
      <path d="M0 106H620V114H0Z" fill="#18225c" />
    </svg>
  );
}
