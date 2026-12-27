import { useLayoutEffect, useRef, type Ref, type TextareaHTMLAttributes } from "react";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & {
  value: string;
  onText: (value: string) => void;
  onEnter: () => void;
  /** Whether it reads as a sentence. Left out, it does as soon as it no longer fits on one line. */
  long?: boolean;
  /** Long, and short enough for the middle size. */
  middle?: boolean;
  field?: Ref<HTMLTextAreaElement>;
};

/** One line of large type for a name. A whole question or a pasted order wraps in ordinary type instead, line by line, so both ends can be read. Shift and Enter adds a line. */
export function Field({ value, onText, onEnter, long, middle, field, ...rest }: Props) {
  const own = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const el = own.current;
    if (!el) return;
    const fit = () => {
      const from = el.scrollTop;
      el.style.height = "";
      delete el.dataset.long;
      if (!(long ?? (value.includes("\n") || el.scrollWidth > el.clientWidth + 1))) return;
      el.dataset.long = "";
      el.style.height = "0";
      el.style.height = `${el.scrollHeight}px`;
      // Past the tallest it gets, stay with the end being written, or wherever they were reading.
      el.scrollTop = document.activeElement === el && el.selectionEnd === el.value.length ? el.scrollHeight : from;
    };
    fit();
    window.addEventListener("resize", fit);
    // The lines break elsewhere once the fonts are in.
    let live = true;
    void document.fonts.ready.then(() => live && fit());
    return () => {
      live = false;
      window.removeEventListener("resize", fit);
    };
  }, [value, long, middle]);
  return (
    <textarea
      {...rest}
      data-mid={middle || undefined}
      ref={(el) => {
        own.current = el;
        if (typeof field === "function") field(el);
        else if (field) field.current = el;
      }}
      rows={1}
      inputMode="search"
      enterKeyHint="search"
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      value={value}
      onChange={(e) => onText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onEnter();
      }}
    />
  );
}
