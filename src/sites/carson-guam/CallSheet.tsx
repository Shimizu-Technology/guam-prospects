import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { hasWords, limit, problem, question, replyHint, validReply } from "./question";

export type Request = { category: string } | { words: string };
export const phone = "(671) 646-0881";
export const tel = "tel:+16716460881";

export function Counter({ value }: { value: string }) {
  const count = value.trim().length;
  return <small aria-live="polite">{count >= limit - 20 ? `${count} / ${limit}` : ""}</small>;
}

export function CallSheet({
  request,
  close,
  contact,
  remember,
}: {
  request: Request;
  close: () => void;
  contact: { business: string; reply: string };
  remember: (details: typeof contact) => void;
}) {
  const category = "category" in request ? request.category : "";
  const [words, setWords] = useState("words" in request ? question(request.words) : "");
  const [amount, setAmount] = useState("");
  const [when, setWhen] = useState("");
  const [business, setBusiness] = useState(contact.business);
  const [reply, setReply] = useState(contact.reply);
  const [checked, setChecked] = useState(false);
  const [preview, setPreview] = useState(false);
  const script = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const returning = useRef<"back" | "edit" | null>(null);

  useEffect(() => {
    if (preview) {
      returning.current = "back";
      script.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
      script.current?.focus({ preventScroll: true });
    } else if (returning.current === "edit" && editor.current) {
      editor.current.focus();
      const end = editor.current.value.length;
      editor.current.setSelectionRange(end, end);
    } else if (returning.current === "back") opener.current?.focus();
  }, [preview]);

  const errors = {
    words: category ? problem(words) : hasWords(words) ? "" : "Write a question for your call.",
    amount: amount.trim() && !/[\p{L}\d]/u.test(amount) ? "Enter an amount or leave it blank." : "",
    when: when.trim() && !/[\p{L}\d]/u.test(when) ? "Enter a date or leave it blank." : "",
    business: hasWords(business) ? "" : "Enter your name or business.",
    reply: validReply(reply) ? "" : replyHint,
  };
  function field(name: keyof typeof errors) {
    return {
      "aria-invalid": checked && !!errors[name],
      "aria-describedby": checked && errors[name] ? "cg-" + name : undefined,
    };
  }
  function error(name: keyof typeof errors) {
    return checked && errors[name] ? (
      <small id={"cg-" + name} className="cg-error">
        {errors[name]}
      </small>
    ) : null;
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChecked(true);
    if (Object.values(errors).some(Boolean)) {
      const form = e.currentTarget;
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    remember({ business: business.trim(), reply: reply.trim() });
    setPreview(true);
  }

  return (
    <Sheet title="Your question for the call" step={preview} onStepBack={() => setPreview(false)} onClose={close}>
      {category && (
        <p className="cg-about">
          About: <strong>{category}</strong>
        </p>
      )}
      {preview ? (
        <div ref={script} tabIndex={-1}>
          <p className="kit-message">{category ? question(words, amount, when) : words.trim()}</p>
          <p className="cg-contact">
            {business.trim()} · {reply.trim()}
          </p>
          <div className="kit-actions">
            <a className="kit-button" href={tel}>
              Call {phone}
            </a>
            <button
              className="kit-button"
              data-quiet=""
              onClick={() => {
                returning.current = "edit";
                history.back();
              }}
            >
              Edit
            </button>
            <button className="kit-button" data-quiet="" onClick={close}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className="kit-field">
            <span>
              {category ? "Item or question" : "Your question"} {category && <Counter value={words} />}
            </span>
            <textarea
              ref={editor}
              rows={2}
              value={words}
              onChange={(e) => setWords(e.target.value)}
              required
              {...field("words")}
            />
            {error("words")}
          </label>
          {category && (
            <div className="kit-pair">
              <label className="kit-field">
                <span>How much (optional)</span>
                <input
                  placeholder="e.g. three cases"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  {...field("amount")}
                />
                {error("amount")}
              </label>
              <label className="kit-field">
                <span>When (optional)</span>
                <input
                  placeholder="e.g. Friday"
                  value={when}
                  onChange={(e) => setWhen(e.target.value)}
                  {...field("when")}
                />
                {error("when")}
              </label>
            </div>
          )}
          <label className="kit-field">
            <span>Name or business</span>
            <input
              autoComplete="organization"
              required
              value={business}
              onChange={(e) => setBusiness(e.target.value)}
              {...field("business")}
            />
            {error("business")}
          </label>
          <label className="kit-field">
            <span>Phone or email for a reply</span>
            <input
              autoComplete="off"
              required
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              {...field("reply")}
            />
            {error("reply")}
          </label>
          <div className="kit-actions">
            <button ref={opener} className="kit-button">
              Preview question
            </button>
          </div>
        </form>
      )}
      <p className="kit-demo">Demo only. Nothing is sent.</p>
    </Sheet>
  );
}
