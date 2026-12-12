/**
 * Guam geography for delivery-route maps, in a 210×250 north-up viewBox.
 *
 * Coastline: public-domain US Census Bureau TIGER/Line 1:500k (STATEFP 66),
 * projected with a cos(13.45°) correction. Village points use the same
 * projection: x ≈ 18 + (lon − 144.62) × 523, y ≈ 14 + (13.652 − lat) × 538,
 * nudged inland where a village sits on the coastline. Labels that would cross the
 * coastline or the route sit out in the water instead.
 */
export interface IslandPlace {
  x: number;
  y: number;
  label: string;
  /** Label offset from the point, and which side the text grows from. */
  dx: number;
  dy: number;
  anchor: "start" | "end" | "middle";
}

export interface IslandGeo {
  name: string;
  viewBox: string;
  outline: string;
  islets: string[];
  places: Record<string, IslandPlace>;
}

export const GUAM: IslandGeo = {
  name: "Guam",
  viewBox: "0 0 210 250",
  outline:
    "M16.0,126.4L26.7,117.3L39.6,116.6L46.1,118.2L51.8,115.6L53.7,117.9L60.4,115.4L63.1,110.9L68.1,112.6L74.4,108.5L82.1,110.3L95.5,108.5L98.5,103.1L95.9,100.9L97.1,95.8L101.8,93.9L106.2,96.1L110.4,94.8L114.2,89.9L112.7,78.9L122.9,60.8L128.3,55.8L130.8,47.2L130.9,31.2L142.3,15.1L147.4,15.8L153.0,19.5L163.8,32.4L168.2,41.4L193.9,45.2L189.7,57.6L185.3,61.5L185.2,69.8L178.1,86.3L159.8,94.9L159.9,99.2L157.1,102.4L148.8,105.8L138.2,118.1L130.4,122.8L128.7,126.3L118.9,131.7L115.6,137.4L109.2,137.0L103.2,140.6L105.7,144.8L103.0,146.6L101.5,152.6L96.6,156.0L99.0,159.2L95.9,170.4L96.9,204.9L92.2,214.6L89.6,215.3L90.1,217.4L87.7,219.4L84.0,217.8L85.4,221.0L78.8,223.4L81.2,225.5L72.7,234.6L69.1,232.6L62.3,235.3L53.3,232.7L52.1,229.7L47.2,230.8L45.1,226.4L39.1,221.7L39.3,214.4L36.8,210.1L39.5,206.8L37.3,206.5L34.5,199.1L36.7,197.4L33.8,195.9L33.9,190.8L30.7,186.6L25.5,183.8L29.2,180.0L33.8,164.0L39.8,151.7L37.2,145.5L27.5,140.9L26.8,136.4L19.3,131.9L16.0,126.4Z",
  islets: [
    "M30.4,240.7L31.6,240.0L35.1,238.1L36.5,237.4L37.3,237.6L37.3,238.4L37.3,238.6L34.3,240.1L31.1,241.8L30.3,241.5L30.4,240.7Z",
  ],
  places: {
    tamuning: { x: 101.5, y: 102, label: "Tamuning", dx: -6, dy: -6, anchor: "end" },
    harmon: { x: 117, y: 90, label: "Harmon", dx: 6, dy: -4, anchor: "start" },
    tumon: { x: 111, y: 93.5, label: "Tumon", dx: 0, dy: 0, anchor: "start" },
    dededo: { x: 132, y: 84, label: "Dededo", dx: -21, dy: -4, anchor: "end" },
    yigo: { x: 157, y: 70, label: "Yigo", dx: 6, dy: 3, anchor: "start" },
    mangilao: { x: 113, y: 123, label: "Mangilao", dx: 6, dy: 5, anchor: "start" },
    talofofo: { x: 89, y: 174, label: "Talofofo", dx: 12, dy: 0, anchor: "start" },
    inarajan: { x: 80, y: 214, label: "Inarajan", dx: 14, dy: 7, anchor: "start" },
    umatac: { x: 43, y: 203, label: "Umatac", dx: -9, dy: 3, anchor: "end" },
    agat: { x: 42, y: 156, label: "Agat", dx: -6, dy: 3, anchor: "end" },
    hagatna: { x: 86, y: 114, label: "Hagåtña", dx: -3, dy: -6, anchor: "end" },
  },
};

export const ISLANDS = { guam: GUAM } satisfies Record<string, IslandGeo>;

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
export function smoothPath(points: { x: number; y: number }[], tension = 0.5): string {
  const first = points[0];
  if (!first) return "";
  let d = `M${first.x},${first.y}`;
  const t = tension / 3;
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? p1;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = p2.y - (p3.y - p1.y) * t;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x},${p2.y}`;
  }
  return d;
}
