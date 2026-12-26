import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { CALL } from "./Frame";
import { question, message, SHOP_EMAIL, type Question } from "./question";
import { SIZES } from "./sizes";
import { useShop, type Asking } from "./state";

const CallShop = ({ quiet }: { quiet?: boolean }) => (
  <a className="kit-button" data-quiet={quiet ? "" : undefined} href={`tel:${CALL.tel}`}>
    Call {CALL.label}
  </a>
);

/** Who is asking, kept for the visit so nobody types it twice. Never stored. */
const asker = { name: "", reply: "" };

/** One question about one thing, with a call link beside it. It shows a preview; nothing is sent. */
function Form({ about, onClose }: { about: Question; onClose: () => void }) {
  const { title, rows, text = "", hint = "Your question", example, when, cake, to = SHOP_EMAIL } = about;
  const [words, setWords] = useState(text);
  const [day, setDay] = useState("");
  const [size, setSize] = useState(about.size ?? "");
  const [flavor, setFlavor] = useState("");
  const [wording, setWording] = useState("");
  const [photo, setPhoto] = useState(false);
  const [name, setName] = useState(asker.name);
  const [reply, setReply] = useState(asker.reply);
  const [preview, setPreview] = useState(false);
  const shownPreview = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it.
      if (previewed.current) previewButton.current?.focus();
      return;
    }
    previewed.current = true;
    const box = shownPreview.current;
    if (!box) return;
    // The form may have been scrolled; the preview is read from its first line.
    for (let up = box.parentElement; up && up.getAttribute("role") !== "dialog"; up = up.parentElement) up.scrollTop = 0;
    box.focus({ preventScroll: true });
  }, [preview]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    Object.assign(asker, { name, reply });
    setPreview(true);
  };
  const pickup = when && (
    <label className="kit-field">
      <span>Pickup day and time{when === "optional" && ", if you know it"}</span>
      <input type="text" required={when === "needed"} autoComplete="off" placeholder="Saturday, 3 pm" value={day} onChange={(e) => setDay(e.target.value)} />
    </label>
  );
  const flavorField = (
    <label className="kit-field">
      <span>Flavor</span>
      <input type="text" required autoComplete="off" placeholder="Carrot cake" value={flavor} onChange={(e) => setFlavor(e.target.value)} />
    </label>
  );
  // On a cake that already has its size and flavor, the box is for anything extra.
  const extra = cake && !cake.custom;

  return (
    <Sheet title={title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shownPreview} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This message would go to <strong className="cb-address">{to}</strong>
          </p>
          <p className="kit-message">{message(about, { question: words, day, size, flavor, wording, photo, name, reply })}</p>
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
            {[...rows, ["Goes to", to] as [string, string]].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {pickup && (cake?.size || cake?.flavor) ? (
            <div className="cb-pair">
              {pickup}
              {cake.size ? (
                <label className="kit-field cb-select">
                  <span>Size</span>
                  <select required value={size} onChange={(e) => setSize(e.target.value)}>
                    <option value="" disabled>
                      Pick one
                    </option>
                    {SIZES.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}, {s.serves} people
                      </option>
                    ))}
                    <option>Not sure yet</option>
                  </select>
                </label>
              ) : (
                flavorField
              )}
            </div>
          ) : (
            pickup
          )}
          {cake && (
            <>
              <div className="cb-pair" data-wide="">
                {cake.size && cake.flavor && flavorField}
                <label className="kit-field">
                  <span>Wording and color, if any</span>
                  <input type="text" autoComplete="off" placeholder="Happy 7th, in pink" value={wording} onChange={(e) => setWording(e.target.value)} />
                </label>
              </div>
              <label className="cb-check">
                <input type="checkbox" checked={photo} onChange={(e) => setPhoto(e.target.checked)} />
                <span>I’ll email a photo to print on top</span>
              </label>
            </>
          )}
          <label className="kit-field">
            <span>{extra ? "Anything else, if you need it" : hint}</span>
            <textarea rows={cake ? 2 : 3} required={!extra} placeholder={example} value={words} onChange={(e) => setWords(e.target.value)} />
          </label>
          <div className="kit-pair">
            <label className="kit-field">
              <span>Name or business</span>
              <input type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>Phone or email</span>
              <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
          </div>
          <div className="kit-actions">
            <button ref={previewButton} type="submit" className="kit-button">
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

export function Ask({ about, onClose }: { about: Asking; onClose: () => void }) {
  const { now, trial } = useShop();
  return <Form about={question(about, now, trial)} onClose={onClose} />;
}
