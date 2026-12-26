import { type CSSProperties } from "react";
import { X } from "lucide-react";

/** The line on a yellow shelf tag that you write on. A long one runs on to a second line, and the question mark stays with its last word. */
export function WritingLine({
  value,
  onChange,
  onFocus,
  onBlur,
  label,
  placeholder,
  question = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  label: string;
  placeholder: string;
  /** Ends the line with a question mark, once the tag has become the question. */
  question?: boolean;
}) {
  return (
    <div className="pg-line" data-written={value.length > 0} style={{ "--len": value.length } as CSSProperties}>
      <label className="pg-line-word">
        {/* The same words behind the box, unseen: they give it its height and carry the question mark. */}
        <span aria-hidden="true">
          {value || placeholder}
          {question && !value.trimEnd().endsWith("?") && <b>?</b>}
        </span>
        <textarea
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
          maxLength={80}
        />
      </label>
      {value && (
        <button type="button" className="pg-line-clear" onClick={() => onChange("")} aria-label="Clear">
          <X size={24} strokeWidth={2.6} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
