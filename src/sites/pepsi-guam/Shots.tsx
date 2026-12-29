import type { CSSProperties } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { PACK_SIZES, SLUG, type Shot } from "./pictures";
import { standing } from "./standing";

/** One real package or glass, sized against the others by how tall it really is. */
export function Pack({ shot, sizes = PACK_SIZES, alt = "", priority }: { shot: Shot; sizes?: string; alt?: string; priority?: boolean }) {
  return (
    <span {...standing} className="pg-shot" data-form={shot.form} style={{ "--tall": shot.tall } as CSSProperties}>
      <SitePhoto slug={SLUG} name={shot.name} alt={alt} sizes={sizes} priority={priority} />
    </span>
  );
}
