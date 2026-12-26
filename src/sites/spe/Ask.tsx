import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { ask as copy, CONTACT, type Pair } from "./copy";
import { line } from "./goods";
import { useSite, type Subject } from "./lang";
import { about, message, starter, type Route } from "./message";
import { Goods } from "./art/Goods";

type Need = "product" | "text" | "business" | "reply";

/** Who is asking, kept for the visit so a buyer with three questions types it once. Never stored. */
const remembered = { business: "", reply: "" };

/** What was written about one thing, kept for the visit. It belongs to that thing and that search only. */
const drafts = new Map<string, { product: string; route: Route; text: string }>();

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
  const items = "lines" in subject ? subject.lines.map(line) : [];
  const byName = "product" in subject;
  const topic = "topic" in subject;
  const opener = starter(subject, lang);

  const key = `${lang} ${JSON.stringify(subject)}`;
  const draft = drafts.get(key);
  const [product, setProduct] = useState(draft?.product ?? (byName ? subject.product : ""));
  const [route, setRoute] = useState<Route>(draft?.route ?? "either");
  const [text, setText] = useState(draft?.text ?? opener);
  const latest = useRef({ product, route, text });
  useEffect(() => {
    latest.current = { product, route, text };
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
  const asked: Subject = byName ? { product } : subject;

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
              {!byName && (
                <p className="spe-about-name">
                  {items.slice(0, 3).map(({ id }) => (
                    <Goods key={id} id={id} />
                  ))}
                  <span>{about(asked, lang)}</span>
                </p>
              )}
              {items.length === 1 && <p>{t(items[0]!.parent)}</p>}
              <p>
                {t(copy.goesTo)}
                {colon}
                {t(copy.to)} <span className="spe-nowrap">{CONTACT.phone}</span>
              </p>
            </div>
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
                  name="text"
                  rows={Math.max(3, opener.split("\n").length + 2)}
                  required={!byName}
                  value={text}
                  placeholder={opener ? undefined : plain(copy.questionHint)}
                  onChange={(e) => (setText(e.target.value), fixed("text"))}
                />
              )}
            </Field>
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
