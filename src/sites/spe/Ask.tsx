import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { ask as copy, CONTACT, fill, type Pair } from "./copy";
import { noFillets } from "./find";
import { line, UNCUT } from "./goods";
import { useSite, type Subject } from "./lang";
import { about, add, message, offerPair, starter, type Route } from "./message";
import { Goods } from "./art/Goods";

type Need = "product" | "text" | "business" | "reply";

/** Who is asking, kept for the visit so a buyer with three questions types it once. Never stored. */
const remembered = { business: "", reply: "" };

/** What was written about one thing, kept for the visit. It belongs to that thing and that search only. */
const drafts = new Map<string, { product: string; route: Route; text: string; off: boolean; ours: Ours }>();

/** Our own plain question: in the box, taken out along with the line, or not there (or no longer word for word). */
type Ours = "in" | "out" | "";

/** Something that looks like a phone number or an email, however it's typed: full-width digits, brackets, both at once. */
const canReplyTo = (reply: string) => {
  const typed = reply.normalize("NFKC");
  return /\d(?:[\s().+ー−-]*\d){6,}/.test(typed) || /[^\s@]+@[^\s@]+\.[^\s@]{2,}/.test(typed);
};

/** A label, its box, and what is missing, in the page's language. The browser's own message follows the phone's. */
function Field({ label, error, children }: { label: ReactNode; error?: ReactNode; children: (props: { "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <label className="kit-field">
      <span>{label}</span>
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
  const opener = starter(subject, lang);

  const key = `${lang} ${JSON.stringify(subject)}`;
  const draft = drafts.get(key);
  const [product, setProduct] = useState(draft?.product ?? (byName ? subject.product : ""));
  const [route, setRoute] = useState<Route>(draft?.route ?? "either");
  const [text, setText] = useState(draft?.text ?? opener);
  /** The line they tapped, taken off again: the message, like the form, no longer names it. */
  const [off, setOff] = useState(draft?.off ?? false);
  const [ours, setOurs] = useState<Ours>(draft?.ours ?? (item && !("text" in subject && subject.text) ? "in" : ""));
  const latest = useRef({ product, route, text, off, ours });
  useEffect(() => {
    latest.current = { product, route, text, off, ours };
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

  // The kit's close button is labelled in English.
  useEffect(() => {
    wrap.current?.closest(".kit-panel")?.querySelector(".kit-close")?.setAttribute("aria-label", lang === "ja" ? "閉じる" : "Close");
  }, [lang]);

  const ja = lang === "ja";
  const colon = ja ? "：" : ": ";
  const asked: Subject = byName ? { product } : item && off ? { topic: "general", text: text.trim() || " ", offer: item.group } : subject;
  const typed = "text" in subject && subject.text;
  const suggestion = typed && !off ? offerPair(asked) : null;
  const offered = suggestion && plain(suggestion);

  const fixed = (need: Need) => missing[need] && setMissing({ ...missing, [need]: undefined });

  function submit(e: FormEvent) {
    e.preventDefault();
    const gaps: Partial<Record<Need, Pair>> = {};
    if (byName && !product.trim()) gaps.product = copy.needProduct;
    if (!byName && !text.trim()) gaps.text = copy.needQuestion;
    if (!business.trim()) gaps.business = copy.needBusiness;
    if (!reply.trim()) gaps.reply = copy.needReply;
    else if (!canReplyTo(reply)) gaps.reply = copy.checkReply;
    setMissing(gaps);
    const first = Object.keys(gaps)[0];
    if (first) {
      (e.currentTarget as HTMLFormElement).querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    Object.assign(remembered, { business, reply });
    setPreview(true);
  }

  function write(value: string) {
    setText(value);
    if (ours === "in" && !value.includes(plain(offerPair(subject) ?? { en: opener, ja: opener }))) setOurs("");
    fixed("text");
  }

  /** Under their own words, never over them. The button goes once it's used, so the next thing to do is the box. */
  function addOffered() {
    if (!offered) return;
    setText(add(text, offered));
    setOurs("in");
    fixed("text");
    box.current?.focus();
  }

  function takeOff(next: boolean) {
    setOff(next);
    // Our own question about "these" means nothing without the line, so it goes and comes back with it. Their words stay, even the same ones.
    const question = plain(offerPair(subject) ?? { en: opener, ja: opener });
    if (next && ours === "in") {
      setText(text.replace(question, "").replace(/\n{2,}/g, "\n").trim());
      setOurs("out");
    } else if (!next && ours === "out") {
      setText(typed ? add(text, question) : [question, text.trim()].filter(Boolean).join("\n"));
      setOurs("in");
    }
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
                {t(copy.call)} {CONTACT.phone}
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
                  {item && <Goods id={item.id} />}
                  <span>
                    {"line" in subject && subject.close && <small>{t(copy.closest)}</small>}
                    {about(subject, lang)}
                  </span>
                  {item && (
                    <button type="button" className="spe-remove" aria-label={fill(plain(copy.removeLabel), { item: about(subject, lang) })} onClick={() => takeOff(true)}>
                      {t(copy.remove)}
                    </button>
                  )}
                </p>
              )}
              {item && !off && <p>{t(item.id === "frozen-fish" && "text" in subject && noFillets(subject.text) ? UNCUT : item.parent)}</p>}
              <p>
                {t(copy.goesTo)}
                {colon}
                {t(copy.to)} <span className="spe-nowrap">{CONTACT.phone}</span>
              </p>
            </div>
            {item && off && (
              <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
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
            <Field label={t(byName ? copy.questionOptional : copy.question)} error={missing.text && t(missing.text)}>
              {(state) => (
                <textarea
                  {...state}
                  ref={box}
                  name="text"
                  rows={Math.max(offered && text.includes(offered) ? 5 : 3, opener.split("\n").length + 2)}
                  required={!byName}
                  value={text}
                  placeholder={opener && !off ? undefined : plain(copy.questionHint)}
                  onChange={(e) => write(e.target.value)}
                />
              )}
            </Field>
            {suggestion && offered && !text.includes(offered) && (
              <button type="button" className="kit-suggest" onClick={addOffered}>
                {t({ en: fill(copy.offer.en, { q: suggestion.en }), ja: fill(copy.offer.ja, { q: suggestion.ja }) })}
              </button>
            )}
            <div className="kit-pair">
              <Field label={t(copy.business)} error={missing.business && t(missing.business)}>
                {(state) => <input {...state} type="text" name="business" required autoComplete="organization" value={business} onChange={(e) => (setBusiness(e.target.value), fixed("business"))} />}
              </Field>
              <Field label={t(copy.reply)} error={missing.reply && t(missing.reply)}>
                {(state) => <input {...state} type="text" name="reply" required autoComplete="email" value={reply} onChange={(e) => (setReply(e.target.value), fixed("reply"))} />}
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
