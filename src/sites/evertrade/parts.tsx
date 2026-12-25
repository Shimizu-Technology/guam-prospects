import { useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { ShimizuCredit } from "../../kit/ConceptShell";
import { SitePhoto } from "../../kit/SitePhoto";
import { BASE, CONTACT, subjectOf, useAsk, type Item, type Subject } from "./lib";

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

/** Size first, then what it is, then how it's packed and its code. Every list on the site uses this row. */
export function Row({
  size,
  name,
  lines,
  subject,
  art,
  dim,
  note,
  chosen,
  onChoose,
}: {
  size?: string;
  name: string;
  lines?: ReactNode;
  subject: Subject;
  art?: ReactNode;
  dim?: boolean;
  note?: string;
  /** Rows that also change a drawing. */
  chosen?: boolean;
  onChoose?: () => void;
}) {
  const ask = useAsk();
  const inside = (
    <>
      {art ?? <span className="row-size">{size}</span>}
      <span className="row-text">
        <span className="row-name">
          <Keep>{name}</Keep>
        </span>
        {lines && <span className="row-lines">{lines}</span>}
        {note && <span className="row-note">{note}</span>}
      </span>
    </>
  );
  return (
    <li className="row" data-dim={dim ? "" : undefined} data-on={chosen ? "" : undefined}>
      {onChoose ? (
        <button type="button" className="row-main" aria-pressed={chosen} onClick={onChoose}>
          {inside}
        </button>
      ) : (
        <span className="row-main">{inside}</span>
      )}
      <button type="button" className="row-ask" onClick={() => ask(subject)} aria-label={`Ask about ${subject.name}`}>
        Ask
      </button>
    </li>
  );
}

export function Codes({ codes }: { codes?: Item["codes"] }) {
  if (!codes?.length) return null;
  return (
    <span className="codes">
      {codes.map(([label, code]) => (
        <span key={label + code}>
          {label && <em>{label} </em>}
          {code}
        </span>
      ))}
    </span>
  );
}

export function ItemRow({ one, size = one.size, name = one.title }: { one: Item; size?: string; name?: string }) {
  return (
    <Row
      size={size}
      name={name}
      subject={subjectOf(one)}
      lines={
        <>
          {one.pack && <span>{one.pack}</span>}
          {one.detail && <span>{one.detail}</span>}
          <Codes codes={one.codes} />
        </>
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
}: {
  label: string;
  name: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (value: T) => void;
  unit?: string;
}) {
  return (
    <fieldset className="stops">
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
  const status = !today
    ? "It's Sunday on Guam, and no Sunday hours are published."
    : now.hour < 12
      ? `It's ${clock(now.hour)} on Guam, before the noon cutoff.`
      : `It's ${clock(now.hour)} on Guam, past today's noon cutoff.`;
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
