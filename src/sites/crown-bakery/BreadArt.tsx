import { useFirstPaint } from "./state";

/**
 * The breads and a pie, engraved. Each one was modelled as a solid form, lit from the upper left and cut
 * into line work in three inks, so the files are plain vector drawings and load like images.
 */
const files = import.meta.glob<string>("./art/*.svg", { query: "?url", import: "default", eager: true });

export type BreadArtName =
  | "pullman" | "rye" | "pandesal" | "baguette" | "boule" | "ciabatta" | "bagels" | "buns" | "ensaymada" | "pig" | "donut" | "pie";

/** Width and height of each drawing, so nothing moves as they load. */
const SIZE: Record<BreadArtName, [number, number]> = {
  pullman: [1200, 581], rye: [1200, 399], pandesal: [1200, 504], baguette: [1200, 366], boule: [1200, 562],
  ciabatta: [1200, 538], bagels: [1200, 647], buns: [1200, 476], ensaymada: [1200, 473], pig: [1200, 432], donut: [1200, 558], pie: [1200, 625],
};

export function BreadArt({ name, className, eager = false, now = false }: { name: BreadArtName; className?: string; /** On the first screen. */ eager?: boolean; /** Just under it: fetched as soon as that screen is drawn, before anybody scrolls. */ now?: boolean }) {
  const [width, height] = SIZE[name];
  const painted = useFirstPaint();
  return <img className={className} src={eager || painted ? files[`./art/${name}.svg`] : undefined} width={width} height={height} alt="" loading={eager || now ? "eager" : "lazy"} decoding="async" />;
}
