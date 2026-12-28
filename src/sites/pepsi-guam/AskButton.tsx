import { spoken, type Product } from "./data";

export type Ask = (p: Product) => void;

export function AskButton({ item, onAsk, line = false, words }: { item: Product; onAsk: Ask; line?: boolean; words?: string }) {
  return (
    <button type="button" className={line ? "pg-btn pg-btn-line" : "pg-btn"} onClick={() => onAsk(item)}>
      {words ?? (
        <>
          Ask<span className="sr-only"> about {spoken(item)}</span>
        </>
      )}
    </button>
  );
}
