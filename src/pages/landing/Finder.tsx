import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react";
import type { Piece } from "./pieces";

type Kit = typeof import("./find") & typeof import("virtual:card-words");
let kit: Kit | null = null;
const load = () => Promise.all([import("./find"), import("virtual:card-words")]).then(([find, words]) => (kit = { ...find, ...words }));

/**
 * The pieces a search leaves, best first. The words it looks in are fetched when someone goes to
 * type, so for a moment after opening a link with a search in it there's no answer yet: null.
 */
export function useFound(pieces: readonly Piece[], query: string): readonly Piece[] | null {
  const [ready, setReady] = useState(kit !== null);
  const [failed, setFailed] = useState(false);
  const wanted = query.trim() !== "";
  // After a dropped connection, each letter typed tries again.
  const again = failed ? query : "";
  useEffect(() => {
    if (wanted && !ready) void load().then(() => setReady(true), () => setFailed(true));
  }, [wanted, ready, again]);
  return useMemo(() => {
    if (!wanted) return pieces;
    if (!ready || !kit) return failed ? pieces : null;
    return kit.findPieces(pieces, query, kit.cardWords).map(({ item, note }) => (note ? { ...item, note } : item));
  }, [pieces, query, wanted, ready, failed]);
}

// A phone at 200% zoom is this narrow, and the longer hint would be cut off.
const narrow = window.matchMedia("(max-width: 260px)");
const onNarrow = (change: () => void) => {
  narrow.addEventListener("change", change);
  return () => narrow.removeEventListener("change", change);
};

export function Finder({ value, onChange, total, found }: { value: string; onChange: (text: string) => void; total: number; found: number }) {
  const id = useId();
  const tight = useSyncExternalStore(onNarrow, () => narrow.matches);
  const says = value.trim() ? `${found} of ${total}` : `${total} sites`;
  return (
    <form className="cs-find" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <label className="cs-sr" htmlFor={id}>
        Find a business by name, or by what it sells
      </label>
      <svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="5.5" />
        <path d="m13 13 4.5 4.5" />
      </svg>
      <input
        id={id}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={80}
        placeholder={tight ? "Try “bakery”" : "A name, or “bakery”"}
        value={value}
        onFocus={() => void load().catch(() => undefined)}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button type="button" onClick={(e) => { onChange(""); (e.currentTarget.form?.elements[0] as HTMLElement | undefined)?.focus(); }}>
          Clear
        </button>
      )}
      <span className="cs-find-count" role="status">
        {says}
      </span>
    </form>
  );
}
