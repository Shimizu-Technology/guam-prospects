/** The search and what it shows. It loads apart from the page, since it knows a lot of words. See search.ts. */
import { Link } from "react-router";
import { Spot } from "../art/art";
import type { Product } from "../data";
import { CANT_TELL, deliveryLine, firstOf, headline, MISREAD, NOT_LISTED, notOurs, sideOf, sideOfItem, UNSORTED, WE_SUPPLY, type Found } from "../find";
import { aboutPlace, GUAM, ISLANDS, SAIPAN, SLUG, tel, whole, type Island, type Office as OfficeAddress } from "../places";
import { useAsk, useKeep } from "../useAsk";
import { Office, Rows } from "./Rows";
import { KEEP_GOING } from "./search";

/** Coca-Cola sizes come from past orders. */
const SUPPLIED = "These sizes have been supplied before. Ask which are available now.";
const ordered = (p: Product) => (p.group === "fountain" || p.group === "packaged") && /\d/.test(p.pack);

function Address({ office, fax = false }: { office: OfficeAddress; fax?: boolean }) {
  return (
    <p>
      {office.town}: {office.address.join(", ")}
      <br />
      <a href={tel(office.phone)}>{whole(office.phone)}</a> ({whole(office.letters)})
      {fax && (
        <>
          <br />
          Fax {whole(office.fax)}
        </>
      )}
    </p>
  );
}

/** The rows, each company's under its own name when both are here. The CO2 is for the fountain, so it sits with Coca-Cola. */
function Grouped({ items: all, close: closest, parts }: { items: Product[]; close: Product[]; parts: Product[][] }) {
  const half = (p: Product) => (sideOfItem(p) === "foremost" ? "Foremost" : "Coca-Cola");
  const halves = [...new Set([...all, ...closest].map(half))];
  const Also = halves.length > 1 ? "h3" : "h2";
  // "10 cases Coke and 5 cases whole milk": the best match for each comes first, so the milk isn't ten rows down.
  const main = all.length > 0 ? all : closest;
  const firsts = halves.length > 1 && parts.length > 1 ? [...new Set(parts.map((rows) => rows.find((p) => main.includes(p))))].filter((p) => p !== undefined) : [];
  const best = firsts.length > 1 && firsts.length < all.length + closest.length ? firsts : [];
  const items = all.filter((p) => !best.includes(p));
  const close = closest.filter((p) => !best.includes(p));
  const top = best.length > 0 && (
    <section key="best" className="hits-half">
      <h2>First match for each</h2>
      <Rows items={best} thumbs />
    </section>
  );
  const rest = halves.filter((name) => [...items, ...close].some((p) => half(p) === name)).map((name) => {
    const own = items.filter((p) => half(p) === name);
    const near = close.filter((p) => half(p) === name);
    return (
      <section key={name} className="hits-half">
        {halves.length > 1 && <h2>{best.length > 0 ? `More from ${name}` : name}</h2>}
        {own.length > 0 && <Rows items={own} thumbs />}
        {near.length > 0 && (
          <>
            {all.length > 0 && <Also className="hits-also">Ask us about these</Also>}
            <Rows items={near} thumbs />
          </>
        )}
      </section>
    );
  });
  return (
    <>
      {top}
      {rest}
    </>
  );
}

export function Results({ found: f, typed, typing, place, first, onAll, onShow, onSay }: { found: Found; typed: string; typing: boolean; place?: Island; /** The pack they tapped on Home, which goes at the top. */ first?: string; onAll: () => void; onShow: () => void; /** Their order said the way they meant it. It goes in the box, where they can see it. */ onSay: (words: string) => void }) {
  const ask = useAsk();
  const cow = useKeep()(`/${SLUG}/chamoorita`);
  const { parts, missing } = f.held ?? f;
  // A place picked earlier counts as given.
  const say = f.delivery ? deliveryLine(typed, place?.name) : f.say;
  const rival = f.held ? undefined : notOurs(typed, f);
  const several = parts.length + missing.length > 1 || typed.includes("\n");
  const askThis = (
    <button type="button" className="btn-red" onClick={() => ask(`find:${typed}`)}>
      {several ? "Ask about this whole request" : "Ask a question"}
    </button>
  );

  // A list after a no can be read two ways, so they say which.
  const either = f.either && !typing && (
    <div className="hits-either" role="group" aria-labelledby="either">
      <p id="either">
        Do you want {f.either.what}, or no {f.either.what.replace(/ and /, " or ")}?
      </p>
      <p className="btns">
        {[[`Want ${f.either.what}`, f.either.want] as const, [`No ${f.either.what.replace(/ and /, " or ")}`, f.either.no] as const].map(([label, words]) => (
          <button key={label} type="button" className="btn-line" onClick={() => onSay(words)}>
            {label}
          </button>
        ))}
      </p>
    </div>
  );

  if (f.kind === "place") {
    const one = f.places.length === 1 ? f.places[0] : undefined;
    return (
      <div className="none">
        <h2>{headline(f)}</h2>
        {say && <p>{say}</p>}
        <p>{one ? aboutPlace(one) : f.places.length === ISLANDS.length ? "We supply ten places. Pick yours to ask about ordering." : `We supply ${f.places.length === 2 ? "both" : "all"} of these. Pick one, or ask about ${f.places.length === 2 ? "both" : "all of them"} at once.`}</p>
        {one ? (
          <>
            {one.id === "guam" || one.id === "saipan" ? (
              <Address office={one.id === "guam" ? GUAM : SAIPAN} />
            ) : (
              <p>
                <Office place={one} side="both" />
              </p>
            )}
            <p className="btns">
              <button type="button" className="btn-red" onClick={() => ask(`island:${one.id}`)}>
                Ask a question
              </button>
            </p>
          </>
        ) : (
          <ul className="tap">
            {f.places.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => ask(`island:${p.id}`)}>
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        )}
        {f.places.length > 1 && f.places.length < ISLANDS.length && (
          <p className="btns">
            <button type="button" className="btn-red" onClick={() => ask(`find:${typed}`)}>
              Ask about this whole request
            </button>
          </p>
        )}
      </div>
    );
  }
  if (typing && !firstOf(f) && f.kind === "none") {
    return (
      <div className="none">
        <h2>{KEEP_GOING}</h2>
        <p className="btns">{askThis}</p>
      </div>
    );
  }
  if (!firstOf(f)) {
    return (
      <div className="none">
        <h2>{headline(f)}</h2>
        {either}
        {say && say !== CANT_TELL && say !== UNSORTED && say !== MISREAD && <p>{NOT_LISTED.test(say) ? WE_SUPPLY : say.replace(`${headline(f)} `, "")}</p>}
        {(f.say === MISREAD || (f.kind === "none" && !f.say && f.gone.length === 0)) && <p>Try one product name, or ask us with your exact words.</p>}
        {f.cow ? (
          <p>
            She’s the Foremost cow. <Link to={cow}>Read how she got her name</Link>.
          </p>
        ) : f.offices ? (
          [GUAM, SAIPAN].map((office) => <Address key={office.town} office={office} fax={/\bfax\b/i.test(typed)} />)
        ) : (
          <p>
            {f.say === MISREAD && f.places.length === 0 && (sideOf(f) ?? "both") === "both" ? (
              <>Pick your place when you ask, and we’ll suggest an office.</>
            ) : (
              <Office place={f.places.length > 0 ? f.places : place} side={sideOf(f) ?? "both"} about="Your question is" />
            )}
          </p>
        )}
        <p className="btns">
          {askThis}
          <button type="button" className="btn-line" onClick={f.held ? onShow : onAll}>
            {f.held ? "Show what we matched" : "See the whole list"}
          </button>
        </p>
        <Spot shape="cheek" />
      </div>
    );
  }
  // When nothing is all of it, asking comes before the rows.
  const onlyClose = f.items.length === 0;
  const chips = f.missing.find((thing) => /\bchips?$/i.test(thing));
  const others = f.missing.filter((thing) => thing !== chips);
  return (
    <div className="hits">
      {either}
      {(f.sister || (f.say && f.say !== CANT_TELL && f.say !== UNSORTED)) && (
        <p className="hits-say">
          {f.sister && `We don’t list ${f.sister}. Ask us about it.`} {rival} {f.say !== CANT_TELL && f.say !== UNSORTED && say}
        </p>
      )}
      {chips && <p className="hits-say">We don’t list {chips}.</p>}
      {others.length > 0 && <p className="hits-say">Also in your question: {others.join(", ")}.</p>}
      {(onlyClose || several) && <div className="btns">{askThis}</div>}
      <Grouped items={[...f.items].sort((a, b) => Number(b.id === first) - Number(a.id === first))} close={f.close} parts={f.parts} />
      {[...f.items, ...f.close].some(ordered) && <p>{SUPPLIED}</p>}
      {!onlyClose && !several && (
        <p>
          Not what you need?{" "}
          <button type="button" onClick={() => ask(`find:${typed}`)}>
            Ask a question
          </button>
        </p>
      )}
      <p>
        <Office place={f.places.length > 0 ? f.places : place} side={sideOf(f) ?? "both"} />
      </p>
    </div>
  );
}
