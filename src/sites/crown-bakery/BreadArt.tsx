import { useFirstPaint } from "./state";

/**
 * The breads, engraved. Each one was modelled as a solid form, lit from the upper left and cut
 * into line work in three inks, so the files are plain vector drawings and load like images.
 */
const files = import.meta.glob<string>("./art/*.svg", { query: "?url", import: "default", eager: true });

export type BreadArtName =
  | "pullman" | "rye" | "pandesal" | "baguette" | "boule" | "ciabatta" | "bagels" | "buns" | "ensaymada" | "pig" | "donut";

/** Width and height of each drawing, so nothing moves as they load. */
const SIZE: Record<BreadArtName, [number, number]> = {
  pullman: [1200, 581], rye: [1200, 399], pandesal: [1200, 467], baguette: [1200, 366], boule: [1200, 562],
  ciabatta: [1200, 561], bagels: [1200, 647], buns: [1200, 476], ensaymada: [1200, 473], pig: [1200, 432], donut: [1200, 558],
};

export function BreadArt({ name, className, eager = false }: { name: BreadArtName; className?: string; eager?: boolean }) {
  const [width, height] = SIZE[name];
  const painted = useFirstPaint();
  return <img className={className} src={eager || painted ? files[`./art/${name}.svg`] : undefined} width={width} height={height} alt="" loading={eager ? "eager" : "lazy"} decoding="async" />;
}
