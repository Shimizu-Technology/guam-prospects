import { Fragment, type CSSProperties } from "react";
import { Cutout } from "../art/LazyCutout";
import { hasPack, PACKS } from "../art/packs";
import { brandOf, packLine, type Product } from "../data";
import { SitePhoto } from "../../../kit/SitePhoto";
import { contactsFor, SLUG, tel, WHO, whole, type Island, type Side } from "../places";
import { useAsk } from "../useAsk";

/** The brand's own square, as the Coca-Cola company's products page shows it. A build without the pictures shows only the names. */
export function Brand({ item }: { item: Product }) {
  const name = brandOf(item);
  return name ? <SitePhoto slug={SLUG} name={`brand-${name}`} alt="" sizes="72px" className="brand" /> : null;
}

/** One line for each name. "Diet Coke" comes in two sizes of syrup, so its name stands once, over both. */
export function Named({ items, id }: { items: Product[]; id?: string }) {
  const ask = useAsk();
  const names = [...new Set(items.map((p) => p.name))];
  return (
    <ul className="rows" id={id}>
      {names.map((name) => {
        const sizes = items.filter((p) => p.name === name);
        return sizes.length > 1 ? (
          <li key={name} className="rows-sizes">
            <strong>{name}</strong>
            {sizes[0] && <Brand item={sizes[0]} />}
            {sizes.map((p) => (
              <button key={p.id} type="button" onClick={() => ask(p.id)}>
                <span className="rows-text">
                  <span className="sr-only">{name}, </span>
                  <span>{packLine(p)}</span>
                </span>
                <span className="ask">Ask</span>
              </button>
            ))}
          </li>
        ) : (
          sizes.map((p) => <Row key={p.id} item={p} onAsk={ask} />)
        );
      })}
    </ul>
  );
}

function Row({ item: p, thumbs = false, onAsk }: { item: Product; thumbs?: boolean; onAsk: (id: string) => void }) {
  return (
    <li>
      <button type="button" onClick={() => onAsk(p.id)}>
        <span className="rows-text">
          <strong>{thumbs ? (p.full ?? p.name) : p.name}</strong>
          <span>{packLine(p)}</span>
        </span>
        {thumbs && p.cut && <Cutout name={p.cut} tint={p.tint} alt="" className="rows-cut" style={{ "--tall": p.group === "milk" || p.group === "water" ? p.tall : 100 } as CSSProperties} />}
        {/* In search results, the real can or bottle when we have it. */}
        {thumbs && hasPack(p.id) ? <SitePhoto slug={SLUG} name={PACKS[p.id]!.photo} alt="" sizes="60px" className="rows-pack" /> : <Brand item={p} />}
        <span className="ask">Ask</span>
      </button>
    </li>
  );
}

export function Rows({ items, thumbs = false }: { items: Product[]; thumbs?: boolean }) {
  const ask = useAsk();
  return (
    <ul className="rows">
      {items.map((p) => (
        <Row key={p.id} item={p} thumbs={thumbs} onAsk={ask} />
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
