import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { CALL } from "./Frame";
import { noticeText } from "./menu";
import { artisan, breadHoliday, dayName, holidayNote, isPast } from "./opening";
import { donutOn, doors, holidayOn, longDate, nextShopDay, weekday } from "./order-clock";
import site from "./site.json";
import { useShop, type Asking } from "./state";

const shop = { label: "Crown Bakery", email: site.contact.email };
const cakes = { label: "Cake orders", email: site.contact.cakeEmail };
const DEPOSIT: Row = ["Deposit", "50% when you order, in the shop or online"];

type Row = [label: string, value: string];
/** Cheesecake is on two of their menus, and each menu has its own address. */
const TWINS = { Cakes: "Cakes. The pies menu has a cheesecake too", Pies: "Pies. For one in a cake size, pick the one under Cakes" };
const an = (text: string) => (/^(8|11|18)\b|^[aeiou]/i.test(text) ? `an ${text}` : `a ${text}`);

interface Question {
  title: string;
  rows: Row[];
  text: string;
  /** Extra guidance over the question box. */
  hint?: string;
  /** Asks for the day and time in a field of its own. */
  when?: boolean;
  to?: { label: string; email: string };
}

const CallShop = ({ quiet }: { quiet?: boolean }) => (
  <a className="kit-button" data-quiet={quiet ? "" : undefined} href={`tel:${CALL.tel}`}>
    Call {CALL.label}
  </a>
);

/** One question about one thing, with a call link beside it. It shows a preview; nothing is sent. */
function Form({ title, rows, text, hint, when = false, to = shop, onClose }: Question & { onClose: () => void }) {
  const [question, setQuestion] = useState(text);
  const [day, setDay] = useState("");
  const [name, setName] = useState("");
  const [reply, setReply] = useState("");
  const [preview, setPreview] = useState(false);
  const shownPreview = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (preview) shownPreview.current?.focus();
  }, [preview]);

  const lines = [title.replace(/^Ask about/, "About"), ...rows.map(([label, value]) => `${label}: ${value}`), ...(when ? [`Pickup: ${day}`] : [])];
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setPreview(true);
  };

  return (
    <Sheet title={title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shownPreview} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {to.label} would get:
          </p>
          <p className="kit-message">{[...lines, "", question, "", `${name} · ${reply}`].join("\n")}</p>
          <div className="kit-actions">
            <CallShop />
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <dl className="kit-rows">
            {[...rows, ["Goes to", `${to.label} · ${to.email}`] as Row].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {when && (
            <label className="kit-field">
              <span>Pickup day and time</span>
              <input type="text" required autoComplete="off" placeholder="Saturday, 3 pm" value={day} onChange={(e) => setDay(e.target.value)} />
            </label>
          )}
          <label className="kit-field">
            <span>{hint ?? "Your question"}</span>
            <textarea rows={3} required value={question} onChange={(e) => setQuestion(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Name or business</span>
            <input type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Phone or email for the reply</span>
            <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
          </label>
          <div className="kit-actions">
            <button type="submit" className="kit-button">
              Preview message
            </button>
            <CallShop quiet />
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}

/** "Ask about ube donuts" */
function donutTitle(name: string): string {
  if (/dozen$/i.test(name)) return "the half-half dozen";
  const kept = /Pebbles$/.test(name) ? name : name.toLowerCase();
  if (/donuts$/.test(kept)) return kept;
  return /(fritter|swirl)$/.test(kept) ? `${kept}s` : `${kept} donuts`;
}

function useQuestion(about: Asking): Question {
  const { now, shown: tried } = useShop();
  // Nobody can still order at a time that has gone by.
  const shown = isPast(now, tried) ? now : tried;
  if (about.kind === "supply") {
    return {
      title: "Ask about regular orders",
      rows: [["About", "Bread for a restaurant, hotel or store"]],
      text: "We’d like to order bread regularly. Can you tell me how your buns and rolls are packed, and what a regular order would cost?",
    };
  }
  if (about.kind === "search") {
    return { title: `Ask about “${about.words}”`, rows: [["Looking for", about.words]], text: `Do you make ${about.words}, and how far ahead should I order?` };
  }
  if (about.kind === "size") {
    return {
      title: `Ask about ${an(about.size.replace(/\u00a0in\b/, "-\u2060inch"))} cake`,
      rows: [["Serves", about.servings], ...(about.stock ? ([["In the shop", about.stock]] as Row[]) : []), ["Order ahead", about.ahead], DEPOSIT],
      when: true,
      hint: "Your question, with the flavor and any words for the cake",
      text: "Can you have it ready by then, and what would it cost?",
      to: cakes,
    };
  }

  const { item } = about;
  if (item.page === "donuts") {
    const next = item.days ? [0, 1, 2, 3, 4, 5, 6].map((n) => nextShopDay(now) + n).find((day) => donutOn(day)?.toLowerCase() === item.name.toLowerCase()) : undefined;
    const title = `Ask about ${donutTitle(item.name)}`;
    if (next === undefined) return { title, rows: item.options ? [["Comes as", item.options]] : [], when: true, text: "I’d like a box of these. Do I need to order ahead?" };
    const holiday = holidayOn(next);
    const made: Row = ["Made on", item.days![0] === 0 ? "Sunday and Wednesday" : "Tuesday and Thursday"];
    if (holiday) return { title, rows: [made, ["Call first", holidayNote(next, now.today)]], text: `Are you open on ${holiday}, and can I get a box of these that day?` };
    return {
      title,
      rows: [made, ["Next", `${next === now.today ? "Today, " : ""}${longDate(next)}`]],
      text: `I’d like a box of these ${next === now.today ? "today" : `on ${weekday(next)}`}. Do I need to order ahead?`,
    };
  }

  const twin = /^(Dinner Rolls|Butter Rolls|Hamburger Buns|Hot Dog Buns|Cinnamon Raisin Rolls|Ultimate Chocolate Cake)$/.test(item.name) && item.options;
  const title = `Ask about ${item.name}${twin ? ` (${item.options})` : ""}`;
  const choice: Row[] = item.options && !twin ? [["Comes as", item.options]] : [];
  /** Around a big holiday the date is the question, so nothing here names one. */
  const around = (holiday: number, order: Row, ready: string): Question => ({
    title,
    rows: [...choice, order, ["Call first", `${holidayNote(holiday, now.today)}. Check pickup days before you order`]],
    text: `${ready}hich days can I pick this up around ${holidayOn(holiday)}, and when should I order?`,
  });

  if (item.page === "cakes") {
    const menus = item.twin ? ([["Menu", TWINS[item.twin]]] as Row[]) : [];
    if (item.about === undefined) {
      const stocked = item.stocked ? ([["In the shop", item.stocked]] as Row[]) : [];
      const party = item.group === "For a party" && !item.stocked;
      return {
        title,
        rows: [...menus, ...stocked, ...(stocked.length ? [] : choice), ...(party ? [DEPOSIT] : [])],
        when: true,
        text: "How far ahead should I order, and what would it cost?",
        to: party ? cakes : shop,
      };
    }
    return {
      title,
      rows: [...menus, ["Made of", item.about], ["Order ahead", noticeText(item) ?? "Most flavors are ready made at 9 in. Ask about larger sizes"], DEPOSIT],
      when: true,
      hint: "Your question, with how many people and any words for the cake",
      text: "Can you have it ready by then, and what would it cost?",
      to: cakes,
    };
  }

  if (item.lead === "artisan") {
    const { day, holiday, check } = artisan(now, shown);
    const order: Row = ["Order", "Two days ahead, with a deposit"];
    if (holiday !== null) return around(holiday, order, "W");
    const later = shown.phase === "after-close" ? "Order tomorrow" : shown.today > now.today ? `Order ${dayName(shown.today, now.today)}` : null;
    return {
      title,
      rows: [
        ...choice,
        order,
        [later ?? "Pickup", later ? `For ${longDate(day)}` : `${longDate(day)} at the earliest`],
        ...(check ? ([["Past 2 pm", "Call to check the date"]] as Row[]) : []),
      ],
      text: `Can I order this for pickup on ${longDate(day)}? How much is the deposit?`,
    };
  }
  if (item.lead === "next") {
    const day = longDate(shown.breadDay);
    const holiday = breadHoliday(shown);
    const open = doors(now) === "open";
    if (holiday !== null) {
      const start = open ? "Do you have this in the shop today? And w" : doors(now) === "holiday" ? "Are you open today? And w" : "W";
      return around(holiday, ["To be sure", "Order by 2 pm, with a deposit, for the next day"], start);
    }
    return {
      title,
      rows: [
        ...choice,
        ["In the shop", "Most breads are, daily. Some are baked in small numbers"],
        ["To be sure", `Order by 2 pm ${dayName(shown.orderDay, now.today)}, with a deposit, for ${day}`],
      ],
      text: `${open ? "Do you have this in the shop today? If not, can I" : "Can I"} order it for pickup on ${day}?`,
    };
  }
  return { title, rows: [...choice, ["From", item.group]], text: "Do you have this in the shop today, or should I order ahead?" };
}

export function Ask({ about, onClose }: { about: Asking; onClose: () => void }) {
  return <Form {...useQuestion(about)} onClose={onClose} />;
}
