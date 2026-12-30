import type { CSSProperties, ReactNode } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import { SLUG } from "../places";
import { PACKS } from "./packs";

export function Drink({ id }: { id: string }) {
  const pack = PACKS[id];
  if (!pack) return null;
  return (
    <span className="drink-art" style={{ "--tall": pack.tall } as CSSProperties}>
      <SitePhoto slug={SLUG} name={pack.photo} alt="" sizes="120px" />
    </span>
  );
}

/** Real cans and bottles in rows, all at one scale. */
export const Drinks = ({ className = "", children }: { className?: string; children: ReactNode }) => <ul className={`drinks ${className}`}>{children}</ul>;
