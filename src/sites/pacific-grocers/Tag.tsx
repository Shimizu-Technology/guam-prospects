import { useEffect, useRef, type CSSProperties, type ReactNode, type Ref } from "react";
import { X } from "lucide-react";

/** The line on a yellow shelf tag that you write on. The word sits in the sentence around it. */
export function WritingLine({
  value,
  onChange,
  onFocus,
  onBlur,
  label,
  placeholder,
  question = false,
  ref,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  label: string;
  placeholder: string;
  /** Ends the line with a question mark, once the tag has become the question. */
  question?: boolean;
  ref?: Ref<HTMLInputElement>;
  children?: ReactNode;
}) {
  // The added "?" goes once the words run past the edge, because it would read as part of a cut-off word.
  const line = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = line.current;
    if (!el) return;
    const fit = () => {
      delete el.dataset.over;
      const input = el.querySelector("input");
      if (question && input && input.scrollWidth > input.clientWidth + 1) el.dataset.over = "";
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [question, value]);
  return (
    <div ref={line} className="pg-line" data-written={value.length > 0} data-long={value.length > 32} style={{ "--len": value.length } as CSSProperties}>
      <label className="pg-line-word" data-value={value || placeholder}>
        <input
          ref={ref}
          type="text"
          size={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          onBlur={onBlur}
          placeholder={placeholder}
          aria-label={label}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={60}
        />
      </label>
      {question && (
        <span className="pg-line-mark" aria-hidden="true">
          ?
        </span>
      )}
      {value && (
        <button type="button" className="pg-line-clear" onClick={() => onChange("")} aria-label="Clear">
          <X size={24} strokeWidth={2.6} aria-hidden="true" />
        </button>
      )}
      {children}
    </div>
  );
}
