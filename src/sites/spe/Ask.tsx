import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { ask as copy, CONTACT, fill, ui, type Pair } from "./copy";
import { loadFinder, movedOn, noFillets, useFinder } from "./finder";
import { line, THIS_LINE, UNCUT } from "./goods";
import { useSite, type Subject } from "./lang";
import { about, add, message, ourQuestion, starter, type Route } from "./message";
import { Crate, Goods } from "./art/Goods";

type Need = "product" | "text" | "business" | "reply";

/** Who is asking, kept for the visit so a buyer with three questions types it once. Never stored. */
const remembered = { business: "", reply: "" };

/** What was written about one thing, kept for the visit. It belongs to that thing and that search only. */
const drafts = new Map<string, Draft>();
interface Draft {
  product: string;
  route: Route;
  text: string;
  /** The line they tapped, taken off again: the message, like the form, no longer names it. */
  off: boolean;
  /** They wrote that they want something else, were asked, and kept it. */
  kept?: boolean;
  /** Where our own plain question starts in the box, or -1. It is followed by place, because a buyer can type the same words. */
  ours: number;
  /** What Remove found in the box and what it left, so Put back can restore it when nothing was written in between. */
  cut?: { before: string; after: string; ours: number };
}

/** Where a sentence that started at `start` is after an edit, or -1 if the edit touched it. */
function follow(before: string, after: string, start: number, length: number): number {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before.at(-1 - tail) === after.at(-1 - tail)) tail += 1;
  return before.length - tail <= start ? start + after.length - before.length : -1;
}

/** Their text without our question. Only the break that came with it goes too; every blank line of theirs stays. */
function without(text: string, start: number, length: number): string {
  const head = text.slice(0, start);
  const tail = text.slice(start + length);
  if (!head || head.endsWith("\n")) return tail ? head + tail.replace(/^(?:\n| +)/, "") : head.slice(0, -1);
  return / $/.test(head) && /^(?: |$)/.test(tail) ? head.slice(0, -1) + tail : head + tail;
}

/** Something that looks like a phone number or an email, however it's typed: full-width digits, brackets, both at once. */
const canReplyTo = (reply: string) => {
  const typed = reply.normalize("NFKC");
  return /\d(?:[\s().+ー−-]*\d){6,}/.test(typed) || /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(typed);
};

/** A label, its box, and what is missing, in the page's language. The browser's own message follows the phone's. */
function Field({ label, hint, error, children }: { label: ReactNode; hint?: ReactNode; error?: ReactNode; children: (props: { "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <label className="kit-field">
      <span>{label}</span>
      {hint && <span className="spe-hint">{hint}</span>}
      {children(error ? { "aria-invalid": true, "aria-describedby": id } : {})}
      {error && (
        <span className="spe-error" id={id}>
          {error}
        </span>
      )}
    </label>
  );
}

/**
 * The kit's AskSheet has fixed English labels, so this builds the same one-question form on the
 * kit's Sheet in either language, and adds the one thing this business needs: air or sea.
 */
export function Ask({ subject, onClose }: { subject: Subject; onClose: () => void }) {
  const { t, plain, lang } = useSite();
  const item = "line" in subject ? line(subject.line) : null;
  const byName = "product" in subject;
  const topic = "topic" in subject;
  const opener = starter(subject);

  const key = `${lang} ${JSON.stringify(subject)}`;
  const draft = drafts.get(key);
  const [product, setProduct] = useState(draft?.product ?? (byName ? subject.product : ""));
  const [route, setRoute] = useState<Route>(draft?.route ?? "either");
  const [text, setText] = useState(draft?.text ?? opener);
  const [off, setOff] = useState(draft?.off ?? false);
  const [ours, setOurs] = useState(draft?.ours ?? -1);
  const [cut, setCut] = useState(draft?.cut);
  const [kept, setKept] = useState(draft?.kept ?? false);
  const latest = useRef<Draft>({ product, route, text, off, kept, ours, cut });
  useEffect(() => {
    latest.current = { product, route, text, off, kept, ours, cut };
  });
  const finished = useRef(false);
  useEffect(() => () => void (finished.current ? drafts.delete(key) : drafts.set(key, latest.current)), [key]);
  const [business, setBusiness] = useState(remembered.business);
  const [reply, setReply] = useState(remembered.reply);
  const [missing, setMissing] = useState<Partial<Record<Need, Pair>>>({});
  const [preview, setPreview] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const still = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it, not on the page body.
      if (previewed.current) previewButton.current?.focus();
      return;
    }
    previewed.current = true;
    // Start the message at its first line, not wherever the form was scrolled to.
    previewRef.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    previewRef.current?.focus({ preventScroll: true });
  }, [preview]);

  // The kit's close button is labelled in English. Changed before it is first shown.
  useLayoutEffect(() => {
    wrap.current?.closest(".kit-panel")?.querySelector(".kit-close")?.setAttribute("aria-label", lang === "ja" ? ui.close.ja : ui.close.en);
  }, [lang]);

  useFinder();
  const wrote = item !== null && text !== opener;
  useEffect(() => {
    if (wrote) void loadFinder();
  }, [wrote]);

  const ja = lang === "ja";
  const colon = ja ? "：" : ": ";
  const pair = ourQuestion(subject);
  const question = pair ? plain(pair) : "";
  /** Their own words, without our question about "these". */
  const theirs = ours >= 0 ? without(text, ours, question.length) : text;
  /** "Make that 2 cases of rice only", with noodles attached. They are asked, and the message waits until they say. */
  const moved = item !== null && !off && !kept && wrote && movedOn(item.id, theirs, "line" in subject ? subject.as : undefined);
  const asked: Subject = byName ? { product } : item && off ? { topic: "general", text: text.trim() || " ", offer: item.group } : subject;
  const offered = off ? "" : question;
  const opening = topic && subject.topic === "opening";

  const fixed = (need: Need) => missing[need] && setMissing({ ...missing, [need]: undefined });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const gaps: Partial<Record<Need, Pair>> = {};
    if (byName && !product.trim()) gaps.product = copy.needProduct;
    if (!byName && (!item || off) && !text.trim()) gaps.text = copy.needQuestion;
    if (!business.trim()) gaps.business = copy.needBusiness;
    if (!reply.trim()) gaps.reply = copy.needReply;
    else if (!canReplyTo(reply)) gaps.reply = copy.checkReply;
    setMissing(gaps);
    const first = Object.keys(gaps)[0];
    if (first) {
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    // Never settled for them: the question comes before the message, even if the search is still on its way.
    if (item && wrote && !off && !kept) {
      await loadFinder();
      if (movedOn(item.id, theirs, "line" in subject ? subject.as : undefined)) {
        requestAnimationFrame(() => {
          still.current?.scrollIntoView({ block: "center" });
          still.current?.querySelector("button")?.focus({ preventScroll: true });
        });
        return;
      }
    }
    setPreview(true);
  }

  function write(value: string) {
    if (ours >= 0) {
      const at = follow(text, value, ours, question.length);
      // A paste can change both sides at once. Ours is still ours if it was the only one there; a second is the buyer's own.
      const once = text.indexOf(question) === text.lastIndexOf(question);
      setOurs(at < 0 && once ? value.indexOf(question) : at);
    }
    setText(value);
    fixed("text");
  }

  /** Under their own words, never over them. The button goes once it's used, so the next thing to do is the box. */
  function addOffered() {
    const next = add(text, question);
    setText(next);
    setOurs(next.length - question.length);
    fixed("text");
    box.current?.focus();
  }

  /** Our own question about "these" means nothing without the line, so it leaves with it, wherever they wrote around it. Their words stay, even the same ones. */
  function takeOff() {
    const after = ours >= 0 ? without(text, ours, question.length) : text;
    setCut({ before: text, after, ours });
    setText(after);
    setOurs(-1);
    setOff(true);
    fixed("text");
    box.current?.focus();
  }

  function keep() {
    setKept(true);
    box.current?.focus();
  }

  /** Everything as it was. Once they have written something else, only the line comes back. */
  function putBack() {
    if (cut && cut.after === text) {
      setText(cut.before);
      setOurs(cut.ours);
    }
    setCut(undefined);
    setOff(false);
    fixed("text");
    box.current?.focus();
  }

  /** Done with this question: the next one about the same thing starts from its own words. */
  function finish() {
    finished.current = true;
    onClose();
  }

  return (
    <Sheet title={plain(copy.title)} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      <div ref={wrap}>
        {preview ? (
          <div ref={previewRef} tabIndex={-1} className="spe-preview">
            <p>{t(copy.sent)}</p>
            <p className="kit-message">{message(asked, lang, { route, text, business, reply })}</p>
            <div className="kit-actions">
              <a className="kit-button" href={CONTACT.phoneHref}>
                {fill(plain(copy.call), { phone: CONTACT.phone })}
              </a>
              <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
                {t(copy.edit)}
              </button>
              <button type="button" className="kit-button" data-quiet="" onClick={finish}>
                {t(copy.done)}
              </button>
            </div>
          </div>
        ) : (
          <form noValidate onSubmit={submit}>
            <div className="spe-about">
              {!byName && !off && about(subject, lang) && (
                <p className="spe-about-name">
                  {item && ("line" in subject && subject.crate ? <Crate /> : <Goods id={item.id} />)}
                  <span>
                    {"line" in subject && subject.close && <small>{t(copy.closest)}</small>}
                    {about(subject, lang)}
                  </span>
                  {item && !moved && (
                    <button type="button" className="spe-remove" aria-label={fill(plain(copy.removeLabel), { item: about(subject, lang) })} onClick={takeOff}>
                      {t(copy.remove)}
                    </button>
                  )}
                </p>
              )}
              {item && !off && <p>{t("line" in subject && (subject.as || subject.brief) ? THIS_LINE : item.id === "frozen-fish" && "text" in subject && noFillets(subject.text) ? UNCUT : item.parent)}</p>}
              <p>
                {t(copy.goesTo)}
                {colon}
                {t(copy.to)} <span className="spe-nowrap">{CONTACT.phone}</span>
              </p>
            </div>
            {item && off && (
              <button type="button" className="kit-suggest" onClick={putBack}>
                {t(copy.putBack, { item: about(subject, lang) })}
              </button>
            )}
            {byName && (
              <Field label={t(copy.product)} error={missing.product && t(missing.product)}>
                {(state) => <input {...state} type="text" name="product" required value={product} placeholder={plain(copy.productHint)} onChange={(e) => (setProduct(e.target.value), fixed("product"))} />}
              </Field>
            )}
            {!topic && (
              <fieldset className="spe-route">
                <legend>{t(copy.route)}</legend>
                <div>
                  {(["either", "air", "sea"] as const).map((value) => (
                    <label key={value}>
                      <input type="radio" name="route" value={value} checked={route === value} onChange={() => setRoute(value)} />
                      <span>{t(copy[value])}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <Field label={t(byName || (item && !off) ? copy.questionOptional : copy.question)} hint={opening && t(copy.openingHint)} error={missing.text && t(missing.text)}>
              {(state) => (
                <textarea
                  {...state}
                  ref={box}
                  name="text"
                  rows={Math.max(opening || (offered && ours >= 0) ? 5 : 3, opener.split("\n").length + 2)}
                  required={!byName && (!item || off)}
                  value={text}
                  placeholder={opening || (opener && !off) ? undefined : plain(byName || (item && !off) ? copy.questionHintItem : copy.questionHint)}
                  onChange={(e) => write(e.target.value)}
                />
              )}
            </Field>
            {/* Under the box, where they are writing. */}
            {item && !off && (
              <div ref={still} role="status">
                {moved && (
                  <div className="spe-moved">
                    <p>{t(copy.still, { item: about(subject, lang) })}</p>
                    <button type="button" onClick={keep}>
                      {t(copy.keep)}
                    </button>
                    <button type="button" aria-label={fill(plain(copy.removeLabel), { item: about(subject, lang) })} onClick={takeOff}>
                      {t(copy.remove)}
                    </button>
                  </div>
                )}
              </div>
            )}
            {pair && offered && ours < 0 && !text.includes(offered) && (
              <button type="button" className="kit-suggest" onClick={addOffered}>
                {t({ en: fill(copy.offer.en, { q: pair.en }), ja: fill(copy.offer.ja, { q: pair.ja }) })}
              </button>
            )}
            <div className="kit-pair">
              <Field label={t(copy.business)} error={missing.business && t(missing.business)}>
                {(state) => <input {...state} type="text" name="business" required autoComplete="organization" value={business} onChange={(e) => (setBusiness((remembered.business = e.target.value)), fixed("business"))} />}
              </Field>
              <Field label={t(copy.reply)} error={missing.reply && t(missing.reply)}>
                {(state) => <input {...state} type="text" name="reply" required autoComplete="email" value={reply} onChange={(e) => (setReply((remembered.reply = e.target.value)), fixed("reply"))} />}
              </Field>
            </div>
            <div className="kit-actions">
              <button ref={previewButton} type="submit" className="kit-button">
                {t(copy.preview)}
              </button>
            </div>
            <p className="kit-demo">{t(copy.demo)}</p>
          </form>
        )}
      </div>
    </Sheet>
  );
}
