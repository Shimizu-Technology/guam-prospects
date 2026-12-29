import { useEffect, useId, useState } from "react";
import type { Piece } from "./pieces";

type Search = typeof import("../../kit/search").searchItems;
let search: Search | null = null;
const load = () => import("../../kit/search").then((kit) => (search = kit.searchItems));

/** The pieces a search leaves. The matcher every concept uses is fetched the first time someone goes to type. */
export function useFound(pieces: readonly Piece[], query: string): readonly Piece[] {
  const [, ready] = useState(search !== null);
  const wanted = query.trim() !== "";
  useEffect(() => {
    if (wanted && !search) void load().then(() => ready(true), () => undefined);
  }, [wanted]);
  return wanted && search ? search(pieces, query, (p) => p.find) : pieces;
}

export function Finder({ value, onChange, total, found }: { value: string; onChange: (text: string) => void; total: number; found: number }) {
  const id = useId();
  const says = value.trim() ? `${found} of ${total}` : `${total} sites`;
  return (
    <form className="cs-find" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <label className="cs-sr" htmlFor={id}>
        Find a business by name or kind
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
        placeholder="A name, or “bakery”"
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
