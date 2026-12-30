import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { howToFill } from "./arrivals";
import { Glass } from "./art/Glass";
import { LIQUIDS } from "./art/liquids";
import { Valve } from "./art/Valve";
import type { Drink } from "./data";
import { GLASS_SIZES, LENS_SIZES, PICTURES, pourOf, SLUG, STREAM_SIZES } from "./pictures";
import { Plate } from "./Plate";
import { standing } from "./standing";

/** The drink's logo. Its name stands there until the logo is here, and stays where a drink has no brand. */
export function Mark({ drink, priority }: { drink: Drink; priority?: boolean }) {
  const { lens } = pourOf(drink);
  return (
    <span {...(lens && PICTURES ? standing : {})} className="pg-mark-in">
      {lens && PICTURES && <SitePhoto slug={SLUG} name={lens} alt="" sizes={LENS_SIZES} priority={priority} />}
      <Plate drink={drink} />
    </span>
  );
}

/** The nozzle, with the drink's logo on its front, or its name where the drink has no brand. */
export function Nozzle({ drink, priority }: { drink: Drink; priority?: boolean }) {
  return (
    <>
      <SitePhoto slug={SLUG} name="valve" alt="" sizes="(min-width: 1024px) 270px, 200px" priority={priority} className="pg-valve" fallback={<Valve className="pg-valve-drawn" />} />
      <span className="pg-lens" data-drawn={PICTURES ? undefined : ""}>
        <Mark drink={drink} priority={priority} />
      </span>
    </>
  );
}

/**
 * A glass of ice under its nozzle. While `on`, it fills: the full glass is uncovered from the foot up, behind the logo
 * printed on it, with the head riding on top. It ends as the plain photograph of the full glass.
 * Until every part has arrived it stays a glass of ice, so nothing ever pours into a blank. If a part never comes, or
 * not by the time `by`, the full glass simply stands there.
 */
export function PourGlass({ drink, on, by, wait = 0, priority = false }: { drink: Drink; on: boolean; by?: number; wait?: number; priority?: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const [filled, setFilled] = useState<"pour" | "still">();
  useEffect(() => {
    if (!on || !PICTURES) return setFilled(undefined);
    let here = true;
    void howToFill(box.current!, by).then((how) => here && setFilled(how));
    return () => {
      here = false;
    };
  }, [on, by]);
  if (!PICTURES) return <span className="pg-glass-drawn">{on && <Glass liquid={LIQUIDS[drink.liquid]} pour from={52} />}</span>;
  const { full, empty, printed, kind, top, foot, wide } = pourOf(drink);
  const part = (name: string, className?: string) => <SitePhoto slug={SLUG} name={name} alt="" sizes={GLASS_SIZES} priority={priority} className={className} />;
  return (
    <span
      ref={(el) => {
        box.current = el;
        standing.ref(el);
      }}
      onLoadCapture={standing.onLoadCapture}
      className="pg-glass"
      data-filled={filled}
      style={{ "--top": top, "--foot": foot, "--wide": wide[0], "--narrow": wide[1], "--wait": `${wait}ms` } as CSSProperties}
    >
      {part(empty)}
      <span className="pg-fall">
        <span>
          <SitePhoto slug={SLUG} name={`stream-${kind}`} alt="" sizes={STREAM_SIZES} priority={priority} />
          <SitePhoto slug={SLUG} name={`stream-${kind}`} alt="" sizes={STREAM_SIZES} priority={priority} />
        </span>
      </span>
      <span className="pg-rise">{part(full)}</span>
      <span className="pg-head">{part(`foam-${kind}`)}</span>
      {printed && part(printed, "pg-printed")}
    </span>
  );
}
