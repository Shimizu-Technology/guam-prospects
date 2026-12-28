import { useRef, type CSSProperties } from "react";
import { X } from "lucide-react";
import { type Words } from "./answer";
import { type Which } from "./plainly";

/** The line on a yellow shelf tag that you write on. A long one runs on to more lines, as many as it needs, and a pasted list keeps its own. Shift and Enter adds a line. */
export function WritingLine({
  value,
  onChange,
  onFocus,
  onBlur,
  label,
  placeholder,
  enter = "go",
}: {
  value: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  label: string;
  placeholder: string;
  /** What a phone writes on its Enter key. */
  enter?: "go" | "search";
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  /** Past two lines beside the heading, it takes the tag's whole width. The tag is narrower on a tablet, so it gets there sooner. */
  const past = (across: number) => value.split("\n").reduce((lines, each) => lines + Math.max(1, Math.ceil(each.length / across)), 0) > 2;
  return (
    <div className="pg-line" data-tall={past(34) ? "all" : past(24) ? "tablet" : undefined} data-written={value.length > 0} data-long={value.length > 18 || value.includes("\n")} style={{ "--len": Math.max(0, ...value.split("\n").map((each) => each.length)) } as CSSProperties}>
      <label className="pg-line-word">
        {/* The same words behind the box, unseen, give it its height. */}
        <span aria-hidden="true">{value ? value.replace(/\n$/, "\n\u00a0") : "\u00a0"}</span>
        <textarea
          ref={box}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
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
          enterKeyHint={enter}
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
export const kept = (text: string) => text.replace(/(\d) (?=(?:fl|oz|lb|gal|am|pm|cans?|bottles?|cases?)\b)/g, "$1\u00a0").replace(/\bfl oz\b/g, "fl\u00a0oz").replace(/(\ba) (?=\d)/g, "$1\u00a0");

/** The two answers to "Do you want bleach and Treet, or no bleach and Treet?". Nothing of it is shown until one is tapped. */
export function WhichOnes({ which, onPick }: { which: Which; onPick: (wants: boolean) => void }) {
  const them = which.one ? which.them : "them";
  return (
    <div className="pg-which" role="group" aria-label={`Do you want ${which.them}?`}>
      <button type="button" onClick={() => onPick(true)}>
        {which.one ? `Yes, ${them}` : "I want them"}
      </button>
      <button type="button" onClick={() => onPick(false)}>
        {which.one ? `No ${them}` : "Leave them out"}
      </button>
    </div>
  );
}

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
