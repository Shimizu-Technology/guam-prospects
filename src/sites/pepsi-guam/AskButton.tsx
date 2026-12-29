import { spoken, type Product } from "./data";

export type Ask = (p: Product) => void;

export function AskButton({ item, onAsk, line = false, words, about = spoken(item) }: { item: Product; onAsk: Ask; line?: boolean; words?: string; about?: string }) {
  return (
    <button type="button" className={line ? "pg-btn pg-btn-line" : "pg-btn"} onClick={() => onAsk(item)}>
      {words ?? (
        <>
          Ask<span className="sr-only"> about {about}</span>
        </>
      )}
    </button>
  );
}
