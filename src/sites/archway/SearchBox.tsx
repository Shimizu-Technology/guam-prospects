import { useLayoutEffect, type RefObject } from "react";
import { loadSearch } from "./search";

/**
 * One line tall until an order is pasted into it, then as tall as the order, up to a third of the screen.
 * Enter searches and Shift+Enter starts a line. There's no limit on what they type.
 */
export function SearchBox({
  id,
  name,
  value,
  box,
  placeholder,
  onChange,
  onEnter,
}: {
  id: string;
  name?: string;
  value: string;
  box: RefObject<HTMLTextAreaElement | null>;
  placeholder: string;
  onChange: (value: string) => void;
  onEnter: (box: HTMLTextAreaElement) => void;
}) {
  // Safari can't size a box to its text by itself yet.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "";
    const more = el.scrollHeight + el.offsetHeight - el.clientHeight;
    if (value && more > el.offsetHeight + 1) el.style.height = `${more}px`;
  }, [value, box]);
  return (
    <textarea
      ref={box}
      id={id}
      name={name}
      rows={1}
      enterKeyHint="search"
      autoComplete="off"
      autoCapitalize="none"
      value={value}
      placeholder={placeholder}
      onFocus={() => void loadSearch().catch(() => undefined)}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onEnter(e.currentTarget);
      }}
    />
  );
}
