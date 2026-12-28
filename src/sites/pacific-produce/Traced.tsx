import { useEffect, useId, type CSSProperties } from "react";
import { trays, type Stamp, type TrayName, type Well } from "./layout";
import traced from "./traced.json";

type Drawing = { w: number; h: number; layers: string[][] };
const drawings = traced as Record<string, Drawing>;

/** The stamped tray in plain vector shapes: rim, bead, wall and floor for each compartment. */
function PlainTray({ name, className }: { name: TrayName; className: string }) {
  const id = useId();
  const tray = trays[name];
  const u = tray.unitsPerCm / 15;
  return (
    <svg viewBox={`0 0 ${tray.width} ${tray.height}`} preserveAspectRatio="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dfe3e8" />
          <stop offset="0.5" stopColor="#bdc4cd" />
          <stop offset="1" stopColor="#a9b1bc" />
        </linearGradient>
        <linearGradient id={`${id}wall`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#6f7986" />
          <stop offset="0.45" stopColor="#9ea7b2" />
          <stop offset="1" stopColor="#f6f4ee" />
        </linearGradient>
        <linearGradient id={`${id}floor`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#dde1e6" />
          <stop offset="0.6" stopColor="#bfc5ce" />
          <stop offset="1" stopColor="#b1b8c3" />
        </linearGradient>
      </defs>
      <rect width={tray.width} height={tray.height} rx={tray.radius} fill="#8d97a4" />
      <rect x={u} y={u} width={tray.width - 2 * u} height={tray.height - 2 * u} rx={tray.radius - u} fill={`url(#${id}rim)`} stroke="#f4f5f6" strokeWidth={1.5 * u} />
      {(Object.entries(tray.wells) as [string, Well][]).map(([key, w]) => {
        const wall = (w.flat ? 8 : 13) * u;
        return (
          <g key={key}>
            <rect x={w.x - u} y={w.y - u} width={w.w + 2 * u} height={w.h + 2 * u} rx={w.r + u} fill="none" stroke="#f7f8f9" strokeWidth={2.4 * u} />
            <rect x={w.x} y={w.y} width={w.w} height={w.h} rx={w.r} fill={`url(#${id}wall)`} />
            <rect x={w.x + wall} y={w.y + wall} width={w.w - 2 * wall} height={w.h - 2 * wall} rx={Math.max(4, w.r - wall * 0.8)} fill={`url(#${id}floor)`} stroke="#eef0f2" strokeWidth={1.4 * u} />
          </g>
        );
      })}
      {("stamps" in tray ? (tray.stamps as Stamp[]) : []).map((s) => (
        <text key={s.text} x={s.x} y={s.y} fontSize={s.size} fontWeight={600} letterSpacing={s.size * 0.07} fill="#33475a" style={{ fontStretch: "88%" }}>
          {s.text}
        </text>
      ))}
    </svg>
  );
}

export default function Traced({
  phone,
  desktop,
  alt,
  className = "",
  style,
  onReady,
}: {
  phone?: string;
  desktop: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  onReady?: () => void;
}) {
  useEffect(() => onReady?.(), [onReady]);
  if (desktop.endsWith("-tray")) {
    return (
      <>
        {phone && <PlainTray name={phone.replace("-tray", "") as TrayName} className={`${className} only-phone`} />}
        <PlainTray name={desktop.replace("-tray", "") as TrayName} className={phone ? `${className} only-wide` : className} />
      </>
    );
  }
  const drawing = drawings[desktop];
  if (!drawing) return null;
  return (
    <svg
      viewBox={`0 0 ${drawing.w} ${drawing.h}`}
      preserveAspectRatio={className?.includes("is-can") ? "xMidYMid meet" : "xMidYMid slice"}
      className={className}
      style={style}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      {drawing.layers.map(([fill, d]) => (
        <path key={fill} fill={fill} fillRule="evenodd" d={d} />
      ))}
    </svg>
  );
}
