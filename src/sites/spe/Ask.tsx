import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { ask as copy, CONTACT, type Pair } from "./copy";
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
  const isProduct = !("topic" in subject);
  const topic = "topic" in subject ? (subject.topic === "opening" ? copy.opening : copy.general) : null;
  const about = item ? plain(item.name) : "typed" in subject ? subject.typed : t(topic!);
  const starter: Pair | null = isProduct ? copy.itemQuestion : topic === copy.opening ? copy.openingQuestion : null;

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

  const colon = lang === "ja" ? "：" : ": ";
  const message = [
    `${t(copy.about)}${colon}${about}`,
    ...(isProduct ? [`${t(copy.route)}${lang === "ja" ? "：" : " "}${t(copy[route])}`] : []),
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
    <Sheet title={plain(copy.title)} onClose={onClose}>
      <div ref={wrap}>
        {preview ? (
          <div ref={previewRef} tabIndex={-1} className="spe-preview">
            <p>
              <strong>{t(copy.sentBold)}</strong> {t(copy.sent)}
            </p>
            <p className="kit-message">{message}</p>
            <div className="kit-actions">
              <a className="kit-button" href={CONTACT.phoneHref}>
                {t(copy.call)} {CONTACT.phone}
              </a>
              <button type="button" className="kit-button" data-quiet="" onClick={() => setPreview(false)}>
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
                <p className="spe-about-name">{about}</p>
                {item?.detail && <p>{t(item.detail)}</p>}
                <p>
                  {t(copy.goesTo)}
                  {colon}
                  {t(copy.to)}
                  {lang === "ja" ? "、" : ", "}
                  <span className="spe-nowrap">{CONTACT.phone}</span>
                </p>
              </div>
            </div>
            {isProduct && (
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
