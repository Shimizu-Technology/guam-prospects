import { useLayoutEffect, useRef, type RefObject } from "react";

/** One line tall until there's more. A pasted order keeps its line breaks, which a plain search box would run together. */
export function FindBox({ id, value, onText, onEnter, onFocus, onBlur, box }: { id: string; value: string; onText: (next: string) => void; onEnter: (box: HTMLTextAreaElement) => void; onFocus?: () => void; onBlur?: () => void; box?: RefObject<HTMLTextAreaElement | null> }) {
  const own = useRef<HTMLTextAreaElement>(null);
  const at = box ?? own;
  useLayoutEffect(() => {
    const node = at.current;
    if (!node) return;
    node.style.height = "0";
    node.style.height = `${node.scrollHeight + 4}px`;
  }, [at, value]);
  return (
    <textarea
      id={id}
      ref={at}
      rows={1}
      value={value}
      onChange={(e) => onText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
        e.preventDefault();
        onEnter(e.currentTarget);
      }}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder="Croissant, bagel"
      autoComplete="off"
      enterKeyHint="search"
    />
  );
}
