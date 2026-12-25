import { Fragment, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { BASE, bagGap, codesAsked, CONTACT, noteOf, packOf, rowName, subjectOf, useAsk, variantOf, type Item, type Subject } from "./lib";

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
export function Row({
  size,
  name,
  detail,
  code,
  pack,
  subject,
  art,
  dim,
  note,
  chosen,
  onChoose,
  more,
}: {
  size?: string;
  name?: string;
  /** Said beside the name when there's room. `always` keeps it on a phone. */
  detail?: { text: string; always?: boolean };
  code?: ReactNode;
  pack?: string;
  subject: Subject;
  art?: ReactNode;
  dim?: boolean;
  note?: ReactNode;
  /** Rows that also change a drawing. */
  chosen?: boolean;
  onChoose?: () => void;
  more?: ReactNode;
}) {
  const ask = useAsk();
  const [sold, ...rest] = (pack ?? "").split(", ");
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
        </span>
      )}
      {code && <span className="row-code">{code}</span>}
      {pack && (
        <span className="row-pack">
          {sold}
          {rest.length > 0 && <span>, {rest.join(", ")}</span>}
        </span>
      )}
      {note && <span className="row-note">{note}</span>}
    </>
  );
  return (
    <li className="row" data-dim={dim ? "" : undefined} data-on={chosen ? "" : undefined} data-nosize={!art && !size ? "" : undefined}>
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
export function ItemRow({ one, size = one.size, name = rowName(one), asked = "", without = "" }: { one: Item; size?: string; name?: string; asked?: string; without?: string }) {
  const ask = useAsk();
  const codes = one.codes ?? [];
  const wanted = codesAsked(one, asked);
  const [view, setView] = useState<"none" | "wanted" | "all">(wanted.length ? "wanted" : "none");
  const open = view !== "none";
  const shown = view === "wanted" ? wanted : codes;
  const gap = bagGap(one);
  const note = noteOf(one) || gap;
  const many = codes.length > 1;
  const about = subjectOf(one);
  if (without) about.question = `Do you have this in ${without}? What does it cost?`;
  // The codes a search asked for come first in the question too, and one alone needs no choosing.
  if (about.pick && wanted.length) about.pick.of.sort((a, b) => Number(wanted.some(([, c]) => c === b.code)) - Number(wanted.some(([, c]) => c === a.code)));
  return (
    <Row
      size={size}
      name={name}
      detail={note ? { text: note, always: gap !== "" || one.group === "cups" || one.group === "lids" } : undefined}
      pack={packOf(one)}
      subject={wanted.length === 1 ? variantOf(one, ...wanted[0]!) : about}
      code={
        many ? (
          <button type="button" className="row-codes" aria-expanded={open} onClick={() => setView(view === "all" ? "none" : "all")}>
            {view === "wanted" && `${wanted.length} of `}
            {codes.length} codes
          </button>
        ) : (
          codes[0] && <Code>{codes[0][1]}</Code>
        )
      }
      more={
        many &&
        open && (
          <ul className="variants">
            {shown.map(([label, code]) => (
              <li key={label + code}>
                <button type="button" onClick={() => ask(variantOf(one, label, code))}>
                  <span>{label}</span>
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

function guamNow() {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Pacific/Guam", weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "0";
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { day, hour: Number(get("hour")) + Number(get("minute")) / 60 };
}

const HOUR_MARKS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
const pct = (hour: number) => `${((hour - 8) / 9) * 100}%`;
const clock = (hour: number) => {
  const h = Math.floor(hour);
  return `${((h + 11) % 12) + 1}:${String(Math.floor((hour - h) * 60)).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

export function HoursScale() {
  const [now] = useState(guamNow);
  const showing = now.hour >= 8 && now.hour <= 17;
  const today = DAYS.find((d) => d.on.includes(now.day));
  const late = today && now.hour >= 12;
  const time = `It's ${clock(now.hour)} on Guam`;
  const status = !today
    ? "It's Sunday on Guam, and no Sunday hours are published."
    : now.hour < today.from
      ? `${time}. Evertrade opens at ${clock(today.from)}, and the same-day cutoff is noon.`
      : now.hour < 12
        ? `${time}, before the noon cutoff.`
        : `${time}, past today's noon cutoff${now.hour >= today.to ? `, and Evertrade closed at ${clock(today.to)}` : ""}.${late && now.day === 6 ? " No Sunday hours are published, so ask which day." : ""}`;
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
                  {showing && d === today && <b style={{ left: pct(now.hour) }} />}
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
