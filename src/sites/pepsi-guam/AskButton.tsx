import { spoken, type Product } from "./data";

export type Ask = (p: Product) => void;

export function AskButton({ item, onAsk, line = false }: { item: Product; onAsk: Ask; line?: boolean }) {
  return (
    <button type="button" className={line ? "pg-btn pg-btn-line" : "pg-btn"} onClick={() => onAsk(item)}>
      Ask<span className="sr-only"> about {spoken(item)}</span>
    </button>
  );
}
