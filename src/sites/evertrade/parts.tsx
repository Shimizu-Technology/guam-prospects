import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { finder, loadFinder } from "./finder";
import { inchesOf, pictureOf } from "./glasses";
import { BASE, bagGap, codeOf, CONTACT, item, nameOf, noteOf, packOf, rowName, shareSaid, subjectOf, twoSizes, useAsk, variantOf, type Item, type Subject } from "./lib";
import { GENERIC, PAIRS, versionOf, type CupLids } from "./pairs";
import type { Answer } from "./search";
import { useGuamNow } from "../../kit/guam-clock";

export function Wordmark() {
  return (
    <SitePhoto
      slug="evertrade"
      name="logo"
      alt="Evertrade Hotel & Restaurant Supplies"
      priority
      sizes="200px"
      className="logo"
      fallback={
        <span className="wordmark">
          <b>Evertrade</b>
          <i />
          <small>Hotel &amp; Restaurant Supplies</small>
        </span>
      }
    />
  );
}

const NAV = [
  ["lids", "Lid chart"],
  ["sizes", "Sizes"],
  ["items", "All items"],
  ["contact", "Contact"],
];

export function Header() {
  return (
    <header className="top">
      <div className="wide top-row">
        <Link to={BASE} className="home-link" aria-label="Evertrade home">
          <Wordmark />
        </Link>
        <nav aria-label="Main">
          {NAV.map(([to, label]) => (
            <NavLink key={to} to={`${BASE}/${to}`}>
              {label}
            </NavLink>
          ))}
        </nav>
        <a className="top-call" href={CONTACT.tel}>
          <span>Call </span>
          {CONTACT.phone}
        </a>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-rule" aria-hidden="true" />
      <div className="wide foot-row">
        <p className="foot-name">Evertrade Hotel &amp; Restaurant Supplies</p>
        <p className="foot-where">
          {CONTACT.street}
          <br />
          {CONTACT.city}
        </p>
        <p>
          <a href={CONTACT.tel}>{CONTACT.phone}</a>
          <br />{" "}
          <a href={CONTACT.mail}>{CONTACT.email}</a>
        </p>
        <ShimizuCredit slug="evertrade" className="foot-credit" />
        <p className="foot-marks">Brand names, logos and packages belong to their owners.</p>
      </div>
    </footer>
  );
}

/** Codes hold together at the line end instead of breaking at their hyphens. */
export function Keep({ children }: { children: string }) {
  return children.split(/(\S*[A-Z]-\S+)/).map((bit, i) =>
    i % 2 ? (
      <span key={i} className="keep">
        {bit}
      </span>
    ) : (
      bit
    ),
  );
}

/** Sizes hold together too: "12–14 oz" never breaks at its dash. */
export function Tight({ children }: { children: string }) {
  return children.split(/(\d[\d.,½¼¾⅔]*(?:–\d[\d.,]*)? (?:oz|mm|gal|mic|mil)\b)/).map((bit, i) =>
    i % 2 ? (
      <span key={i} className="keep">
        {bit}
      </span>
    ) : (
      bit
    ),
  );
}

/** Size first, then what it is and its code, with the case pack under the size. Every list on the site uses this row. */
/** "Tap" for a finger, "click" for a mouse. Only one of them shows or is read out. */
export function Tap({ up }: { up?: boolean }) {
  return (
    <>
      <span className="by-touch">{up ? "Tap" : "tap"}</span>
      <span className="by-mouse">{up ? "Click" : "click"}</span>
    </>
  );
}

export function Row({
  size,
  name,
  detail,
  code,
  pack,
  subject,
  art,
  open,
  note,
  chosen,
  onChoose,
  more,
  photo,
}: {
  size?: string;
  name?: string;
  /** Said beside the name when there's room. `always` keeps it on a phone. */
  detail?: { text: string; always?: boolean; /** The rest of it, only when there's room. */ rest?: string };
  code?: ReactNode;
  pack?: string;
  subject: Subject;
  art?: ReactNode;
  /** The list doesn't settle this one, so it never looks like a match. */
  open?: boolean;
  note?: ReactNode;
  /** Rows that also change a drawing. */
  chosen?: boolean;
  onChoose?: () => void;
  more?: ReactNode;
  photo?: ReactNode;
}) {
  const ask = useAsk();
  // "2 × 100 per case" breaks only before "per case", and only where the line is too short for it.
  const [sold, ...rest] = (pack ?? "").replace(/^(\d+) × (\d+) per case$/, "$1\u00a0×\u00a0$2 per\u00a0case").split(", ");
  const inside = (
    <>
      {art ?? <span className="row-size">{size && <Tight>{size}</Tight>}</span>}
      {(name || detail) && (
        <span className="row-name">
          {name && <Tight>{name}</Tight>}
          {detail && (
            <span className="row-detail" data-always={detail.always ? "" : undefined}>
              <Tight>{detail.text}</Tight>
            </span>
          )}
          {detail?.rest && <span className="row-detail">{detail.rest}</span>}
        </span>
      )}
      {code && <span className="row-code">{code}</span>}
      {pack && (
        <span className="row-pack">
          {sold}
          {rest.length > 0 && (
            <>
              , <span>{rest.join(", ")}</span>
            </>
          )}
        </span>
      )}
      {note && <span className="row-note">{note}</span>}
    </>
  );
  return (
    <li className="row" data-open={open ? "" : undefined} data-on={chosen ? "" : undefined} data-nosize={!art && !size ? "" : undefined} data-photo={photo ? "" : undefined}>
      {photo}
      {onChoose ? (
        <button type="button" className="row-main" aria-pressed={chosen} onClick={onChoose}>
          {inside}
        </button>
      ) : (
        <div className="row-main">{inside}</div>
      )}
      <button type="button" className="row-ask" onClick={() => ask(subject)} aria-label={`Ask about ${subject.name}`}>
        Ask
      </button>
      {more}
    </li>
  );
}

/** A code holds together at the end of a line instead of breaking at its hyphens. */
export function Code({ children }: { children: string }) {
  return children.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className="keep">{word}</span>
    </Fragment>
  ));
}

/** Any item on the list. One with several codes opens to show each, and opens at the ones a search asked for. */
export function ItemRow({ one, size = one.size, name = rowName(one), answer = null, photo = false }: { one: Item; size?: string; name?: string; answer?: Answer | null; /** The only one found, so it's shown too, if there's a picture of it. */ photo?: boolean }) {
  const ask = useAsk();
  const real = photo && inchesOf(one.id) ? getPrivateImage("evertrade", pictureOf(one.id)) : undefined;
  const wide = real ? (inchesOf(one.id) * real.width) / real.height : 0;
  const codes = answer ? finder().codesLeft(one, answer) : (one.codes ?? []);
  const asked = answer ? finder().codesAsked(one, answer) : [];
  const wanted = asked.length < codes.length ? asked : [];
  const [view, setView] = useState<"none" | "wanted" | "all">(wanted.length ? "wanted" : "none");
  const open = view !== "none";
  const shown = view === "wanted" ? wanted : codes;
  const gap = bagGap(one);
  const note = [answer ? finder().noteLeft(noteOf(one), answer) : noteOf(one), gap].filter(Boolean).join(". ");
  const many = codes.length > 1;
  const about = answer ? finder().askFor(one, answer) : subjectOf(one);
  return (
    <Row
      size={shareSaid((answer && size === one.size ? finder().sizeLeft(one, answer) : size) ?? "")}
      name={name}
      detail={note ? { text: note, rest: twoSizes(one)?.rest, always: gap !== "" || twoSizes(one) !== undefined || one.group === "cups" || one.group === "lids" } : undefined}
      pack={packOf(one)}
      photo={
        real && (
          <span className="row-photo" style={{ ["--tall" as string]: inchesOf(one.id), ["--wide" as string]: wide.toFixed(3) }}>
            <SitePhoto slug="evertrade" name={pictureOf(one.id)} alt={`Libbey ${codeOf(one.id)}, ${one.title}`} sizes={`${Math.round(wide * 18)}px`} />
          </span>
        )
      }
      subject={about}
      code={
        many ? (
          <button type="button" className="row-codes" aria-expanded={open} onClick={() => setView(view === "all" ? "none" : "all")}>
            {view === "wanted" && `${wanted.length} of `}
            {codes.length} codes
          </button>
        ) : (
          codes[0] && <Code>{`${(one.codes ?? []).length > 1 ? `${shareSaid(codes[0][0])} ` : ""}${codes[0][1]}`}</Code>
        )
      }
      more={
        many &&
        open && (
          <ul className="variants">
            {shown.map(([label, code]) => (
              <li key={label + code}>
                <button type="button" onClick={() => ask(answer ? finder().askForCode(one, label, code, answer) : variantOf(one, label, code))}>
                  <span>{shareSaid(label)}</span>
                  <b>
                    <Code>{code}</Code>
                  </b>
                  <i>Ask</i>
                </button>
              </li>
            ))}
          </ul>
        )
      }
    />
  );
}

/** What the list leaves out about some lids. It never says they don't have it. */
const UNSAID: Record<NonNullable<CupLids["unsaid"]>, (whose: string) => string> = {
  opening: (whose) => `whether ${whose} lids have holes`,
  material: (whose) => `what ${whose} lids are made of`,
  "kind of plastic": (whose) => `which plastic ${whose} lids are`,
  color: (whose) => `what color ${whose} lids are`,
  origin: (whose) => `where ${whose} lids are made`,
  brand: (whose) => `what brand ${whose} lids are`,
};
const unsaid = (what: NonNullable<CupLids["unsaid"]>, whose: string) => `Evertrade doesn't say ${UNSAID[what](whose)}. Ask to confirm.`;

/** One cup from the lid chart, then only the lids listed for it. The cup's own name is the heading. */
export function CupRows({ cup, answer, as: Heading }: { cup: CupLids; answer: Answer; as: "h2" | "h3" }) {
  const ask = useAsk();
  const kinds = cup.ids.map(item);
  const one = kinds[0]!;
  const { askForPair } = finder();
  const about = askForPair(cup.ids, answer);
  const name = nameOf(kinds.length > 1 ? { ...one, title: one.title.replace(/, white$/, "") } : one);
  const lidRow = (ids: number[], open?: boolean) => {
    const lid = item(ids[0]!);
    const note = noteOf(lid);
    return <Row key={ids[0]} size={lid.size} name={ids.length > 1 ? "Sipper dome lid, white or black" : rowName(lid)} detail={note ? { text: note, always: true } : undefined} code={<Code>{lid.codes![0]![1]}</Code>} pack={packOf(lid)} subject={askForPair(ids, answer)} open={open} />;
  };
  return (
    <section className="cup-rows">
      <div className="cup-head">
        <Heading>
          <Tight>{name}</Tight>
        </Heading>
        <p>
          {cup.ids.map((id) => (
            <span key={id} className="keep">
              <b>{item(id).codes![0]![1]}</b>
              {versionOf(id) && ` ${versionOf(id)}`}
            </span>
          ))}
          <span className="keep">{cup.mm ? `${cup.mm} mm rim` : "Rim not listed"}</span>
          {one.pack && <span>{packOf(one)}</span>}
        </p>
        {cup.ids.some((id) => versionOf(id) === "generic") && <p className="cup-note">{GENERIC}</p>}
        {noteOf(one).startsWith("Listed two ways") && <p className="cup-note">{noteOf(one)}</p>}
        <button type="button" className="row-ask" onClick={() => ask(about)} aria-label={`Ask about ${name}`}>
          Ask
        </button>
      </div>
      {cup.open && cup.lids.length > 0 && <p className="cup-open">{cup.mm ? "Rim unconfirmed" : "Same size, fit unconfirmed"}</p>}
      {cup.lids.length ? (
        <ul className="rows">{cup.lids.map((ids) => lidRow(ids, cup.open))}</ul>
      ) : (
        // A lid the buyer ruled out is still on the list.
        !cup.ask?.length && <p className="cup-none">{cup.unsaid ? unsaid(cup.unsaid, "its") : cup.wants ? `No ${cup.wants} listed. Ask.` : PAIRS.some((row) => row.ids.includes(one.id) && row.lids.length) ? "No other lid listed. Ask." : "No lid listed. Ask."}</p>
      )}
      {cup.ask && cup.ask.length > 0 && (
        <>
          <p className="cup-open">Opening not listed</p>
          <ul className="rows">{cup.ask.map((ids) => lidRow(ids, true))}</ul>
        </>
      )}
      {cup.unsaid && cup.lids.length > 0 && <p className="cup-none">{unsaid(cup.unsaid, "the other")}</p>}
    </section>
  );
}

/** The search box. A pasted order keeps its lines: Enter searches, Shift and Enter starts a new line. */
export function FindBox({ id, label, value, placeholder, onChange, onEnter, children }: { id: string; label: string; value: string; placeholder: string; onChange: (text: string) => void; onEnter: () => void; children?: ReactNode }) {
  const box = useRef<HTMLTextAreaElement>(null);
  // Browsers that can't size a box to its text get it done here.
  useLayoutEffect(() => {
    const el = box.current!;
    if (CSS.supports("field-sizing", "content")) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [value]);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="find-box">
        <textarea
          id={id}
          ref={box}
          rows={1}
          value={value}
          onFocus={() => void loadFinder().catch(() => {})}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            onEnter();
          }}
          placeholder={placeholder}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          enterKeyHint="search"
        />
        {children}
      </div>
    </>
  );
}

/** Radio buttons that read as marks on a scale. */
export function Stops<T extends string | number>({
  label,
  name,
  options,
  value,
  onChange,
  unit,
  className = "",
}: {
  label: string;
  name: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
  unit?: string;
  className?: string;
}) {
  return (
    <fieldset className={`stops ${className}`}>
      <legend>{label}</legend>
      <div className="stops-row">
        {options.map((o) => (
          <label key={o.value}>
            <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>{o.text}</span>
          </label>
        ))}
        {unit && <span className="stops-unit">{unit}</span>}
      </div>
    </fieldset>
  );
}

/* ---------- Hours, measured ---------- */

const DAYS = [
  { days: "Mon to Thu", from: 8.5, to: 16, text: "8:30 AM – 4:00 PM", on: [1, 2, 3, 4] },
  { days: "Friday", from: 8.5, to: 17, text: "8:30 AM – 5:00 PM", on: [5] },
  { days: "Saturday", from: 8.5, to: 12.5, text: "8:30 AM – 12:30 PM", on: [6] },
];

const HOUR_MARKS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const pct = (hour: number) => `${((hour - 8) / 9) * 100}%`;
const clock = (minutes: number) => `${((Math.floor(minutes / 60) + 11) % 12) + 1}:${String(minutes % 60).padStart(2, "0")} ${minutes < 720 ? "AM" : "PM"}`;

export function HoursScale() {
  const { weekday, minutes } = useGuamNow();
  const hour = minutes / 60;
  const showing = hour >= 8 && hour <= 17;
  const today = DAYS.find((d) => d.on.includes(weekday));
  const late = today && hour >= 12;
  const time = `It's ${clock(minutes)} on Guam`;
  const status = !today
    ? "It's Sunday on Guam, and no Sunday hours are published."
    : hour < today.from
      ? `${time}. Evertrade opens at ${clock(today.from * 60)}, and the same-day cutoff is noon.`
      : hour < 12
        ? `${time}, before the noon cutoff.`
        : `${time}, past today's noon cutoff${hour >= today.to ? `, and Evertrade closed at ${clock(today.to * 60)}` : ""}.${late && weekday === 6 ? " No Sunday hours are published, so ask which day." : ""}`;
  return (
    <div className="hours">
      <div className="hours-chart">
        <div className="hours-marks" aria-hidden="true">
          {HOUR_MARKS.map((h) => (
            <span key={h} style={{ left: pct(h) }} data-noon={h === 12 ? "" : undefined}>
              {h === 12 ? "Noon" : ((h + 11) % 12) + 1}
            </span>
          ))}
        </div>
        <dl>
          {DAYS.map((d) => (
            <div key={d.days}>
              <dt>{d.days}</dt>
              <dd>
                <span className="hours-text">{d.text}</span>
                <span className="hours-bar" aria-hidden="true">
                  <i className="before" style={{ left: pct(d.from), width: `calc(${pct(12)} - ${pct(d.from)})` }}>
                    {d === DAYS[0] && "Same day"}
                  </i>
                  <i className="after" style={{ left: pct(12), width: `calc(${pct(d.to)} - ${pct(12)})` }}>
                    {d === DAYS[0] && "Next day"}
                  </i>
                  {d.on[0] === 6 && (
                    <i className="which" style={{ left: pct(d.to) }}>
                      Ask which day
                    </i>
                  )}
                  {showing && d === today && hour < d.to && <b style={{ left: pct(hour) }} />}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="hours-now">{status} These are Evertrade's published hours, so call first on a holiday.</p>
    </div>
  );
}
