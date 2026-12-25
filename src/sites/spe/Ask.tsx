import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { ask as copy, CONTACT } from "./copy";
import { line } from "./goods";
import { useSite, type Subject } from "./lang";
import { Goods } from "./art/Goods";

type Route = "either" | "air" | "sea";

/**
 * The kit's AskSheet has fixed English labels, so this builds the same one-question form on the
 * kit's Sheet in either language, and adds the one thing this business needs: air or sea.
 */
export function Ask({ subject, onClose }: { subject: Subject; onClose: () => void }) {
  const { t, plain, lang } = useSite();
  const item = "line" in subject ? line(subject.line) : null;
  const word = "line" in subject ? subject.word : undefined;
  const byName = "product" in subject;
  const topic = "topic" in subject ? subject.topic : null;
  const starter = item ? (item.group === "food" ? copy.foodQuestion : copy.goodsQuestion) : byName ? copy.goodsQuestion : topic === "opening" ? copy.openingQuestion : null;

  const [product, setProduct] = useState(byName ? subject.product : "");
  const [route, setRoute] = useState<Route>("either");
  const [text, setText] = useState(starter ? plain(starter) : "");
  const [business, setBusiness] = useState("");
  const [reply, setReply] = useState("");
  const [preview, setPreview] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preview) previewRef.current?.focus();
  }, [preview]);

  // The kit's close button is labelled in English.
  useEffect(() => {
    wrap.current?.closest(".kit-panel")?.querySelector(".kit-close")?.setAttribute("aria-label", lang === "ja" ? "閉じる" : "Close");
  }, [lang]);

  const ja = lang === "ja";
  const colon = ja ? "：" : ": ";
  const about = item ? `${plain(item.name)}${word ? (ja ? `（${word}）` : ` (${word})`) : ""}` : byName ? product.trim() : plain(topic === "opening" ? copy.opening : copy.general);
  const message = [
    `${plain(topic ? copy.matter : copy.item)}${colon}${about}`,
    ...(topic ? [] : [`${plain(copy.route)}${ja ? "：" : " "}${plain(copy[route])}`]),
    "",
    text,
    "",
    business,
    reply,
  ].join("\n");

  function submit(e: FormEvent) {
    e.preventDefault();
    setPreview(true);
  }

  return (
    <Sheet title={t(copy.title)} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      <div ref={wrap}>
        {preview ? (
          <div ref={previewRef} tabIndex={-1} className="spe-preview">
            <p>
              <strong>{t(copy.sentBold)}</strong>
              {ja ? "" : " "}
              {t(copy.sent)}
            </p>
            <p className="kit-message">{message}</p>
            <div className="kit-actions">
              <a className="kit-button" href={CONTACT.phoneHref}>
                {t(copy.call)} {CONTACT.phone}
              </a>
              <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
                {t(copy.edit)}
              </button>
              <button type="button" className="kit-button" data-quiet="" onClick={onClose}>
                {t(copy.done)}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit}>
            <div className="spe-about">
              {item && <Goods id={item.id} />}
              <div>
                {!byName && <p className="spe-about-name">{about}</p>}
                {item && <p>{t(item.parent)}</p>}
                <p>
                  {t(copy.goesTo)}
                  {colon}
                  {t(copy.to)}
                  <br />
                  <span className="spe-nowrap">{CONTACT.phone}</span>
                </p>
              </div>
            </div>
            {byName && (
              <label className="kit-field">
                <span>{t(copy.product)}</span>
                <input type="text" required value={product} placeholder={plain(copy.productHint)} onChange={(e) => setProduct(e.target.value)} />
              </label>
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
            <label className="kit-field">
              <span>{t(copy.question)}</span>
              <textarea rows={3} required value={text} onChange={(e) => setText(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>{t(copy.business)}</span>
              <input type="text" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>{t(copy.reply)}</span>
              <input type="text" required value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
            <div className="kit-actions">
              <button type="submit" className="kit-button">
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
