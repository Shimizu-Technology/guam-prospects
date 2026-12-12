import { useSearchParams } from "react-router";
import { useDistributor } from "../context";
import type { BreakUiMode } from "../types";

const OPTIONS: { id: BreakUiMode; label: string }[] = [
  { id: "live", label: "Live data" },
  { id: "worst", label: "Worst case" },
  { id: "one", label: "1 item" },
  { id: "empty", label: "Empty" },
];

/**
 * Dev-only stress test toggle (`break-ui` skill).
 * Stripped automatically in production builds via `import.meta.env.DEV`.
 * Shown in dev when `?data=` is present and no modal sheet is open.
 */
export function BreakUiToggle() {
  const { site, breakUiMode, setBreakUiMode, activePriceItem, quoteSheetOpen } = useDistributor();
  const [searchParams] = useSearchParams();

  if (!import.meta.env.DEV) return null;
  if (!searchParams.has("data")) return null;
  if (activePriceItem || quoteSheetOpen) return null;

  return (
    <div
      role="region"
      aria-label="Development stress-test data switcher"
      className={`fixed left-1/2 z-40 ${site.structure === "search-dock" ? "top-3" : "bottom-3"} -translate-x-1/2 rounded-full border border-slate-300 bg-slate-100/95 p-1 shadow-lg backdrop-blur`}
    >
      <div className="flex items-center gap-0.5 text-xs font-medium text-slate-700">
        {OPTIONS.map((opt) => {
          const active = breakUiMode === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setBreakUiMode(opt.id)}
              aria-pressed={active}
              className={`rounded-full px-2.5 py-1 whitespace-nowrap transition-colors ${
                active ? "bg-white text-slate-950 shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
