import { useRef, type CSSProperties } from "react";
import { X } from "lucide-react";
import { type Words } from "./answer";

/** The line on a yellow shelf tag that you write on. A long one runs on to more lines, as many as it needs. */
export function WritingLine({
  value,
  onChange,
  onFocus,
  onBlur,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  label: string;
  placeholder: string;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="pg-line" data-written={value.length > 0} data-long={value.length > 60} style={{ "--len": value.length } as CSSProperties}>
      <label className="pg-line-word">
        {/* The same words behind the box, unseen, give it its height. */}
        <span aria-hidden="true">{value || placeholder}</span>
        <textarea
          ref={box}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\s*\n\s*/g, " "))}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            e.preventDefault();
            e.currentTarget.form?.requestSubmit();
          }}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
        />
      </label>
      {value && (
        <button
          type="button"
          className="pg-line-clear"
          onClick={() => {
            onChange("");
            box.current?.focus();
          }}
          aria-label="Clear"
        >
          <X size={24} strokeWidth={2.6} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** "a 5 oz size" stays on one line. */
export const kept = (text: string) => text.replace(/(\d) (?=(?:fl|oz|lb|gal|am|pm|cans?|bottles?|cases?)\b)/g, "$1\u00a0").replace(/(\ba) (?=\d)/g, "$1\u00a0");

/** The answer under the line. Only an item's name, or an answer that fits on one line, is set large. */
export function Answered({ words: { before, lead, more } }: { words: Words }) {
  if (before)
    return (
      <p>
        {before} <strong data-in="line">{lead}</strong>
        {kept(more)}
      </p>
    );
  return (
    <p>
      {lead && <strong data-long={lead.length > 34}>{kept(lead)}</strong>}
      {kept(more)}
    </p>
  );
}
