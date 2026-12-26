import { useLayoutEffect, type KeyboardEvent, type Ref, useRef, useImperativeHandle } from "react";
import { loadReader } from "./useReader";

/** Browsers that can't size a box to its text get it measured. */
const GROWS = typeof CSS !== "undefined" && CSS.supports("field-sizing", "content");

/**
 * A search box for one food or a whole order. It starts one line tall and grows, so a list pasted from
 * someone's notes keeps its lines. Enter searches, Shift and Enter starts a line. Nothing is ever cut.
 */
export function SearchBox({ ref, id, value, placeholder, onChange, onBlur }: { ref?: Ref<HTMLTextAreaElement>; id: string; value: string; placeholder: string; onChange: (text: string) => void; onBlur?: () => void }) {
  const box = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(ref, () => box.current!);
  useLayoutEffect(() => {
    if (GROWS) return;
    const area = box.current!;
    const fit = () => {
      area.style.height = "auto";
      area.style.height = `${area.scrollHeight + area.offsetHeight - area.clientHeight}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter also accepts a word from a Japanese or Korean keyboard, and that isn't a search.
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    e.currentTarget.form?.requestSubmit();
  };

  return (
    <textarea
      ref={box}
      id={id}
      className="search-box"
      rows={1}
      value={value}
      placeholder={placeholder}
      autoComplete="off"
      autoCapitalize="none"
      enterKeyHint="search"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
      onFocus={loadReader}
      onBlur={onBlur}
    />
  );
}
