import { Fragment } from "react";
import { Cutout } from "../art/LazyCutout";
import { packLine, type Product } from "../data";
import { contactsFor, tel, WHO, whole, type Island, type Side } from "../places";
import { useAsk } from "../useAsk";

export function Rows({ items, thumbs = false }: { items: Product[]; thumbs?: boolean }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((p) => (
        <li key={p.id}>
          <button type="button" onClick={() => ask(p.id)}>
            <span className="rows-text">
              <strong>{thumbs ? (p.full ?? p.name) : p.name}</strong>
              <span>{packLine(p)}</span>
            </span>
            {thumbs && p.cut && <Cutout name={p.cut} tint={p.tint} alt="" className="rows-cut" />}
            <span className="ask">Ask</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The office to suggest for the place they picked or named, the same one the inquiry shows. Without a place, only whose products these are. */
export function Office({ place, side, about = "Questions about these are" }: { place?: Island | Island[]; side: Side; about?: string }) {
  const offices = contactsFor(place, side);
  if (offices.length === 0) return `${about} for ${whole(WHO[side])}. Pick your place when you ask, and we’ll suggest an office.`;
  const list = offices.map((c, i) => (
    <Fragment key={c.phone}>
      {i > 0 ? ` or ${c.office}` : whole(c.label)}, <a href={tel(c.phone)}>{whole(c.phone)}</a>
      {c.letters && ` (${whole(c.letters)})`}
    </Fragment>
  ));
  return (
    <>
      Suggested office{offices.length > 1 && "s"}: {list}.
    </>
  );
}
