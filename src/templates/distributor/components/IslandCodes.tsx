import { useDistributor } from "../context";

/** The island codes in mono, led by the speed stripes. */
export function IslandCodes({ className = "" }: { className?: string }) {
  const { site } = useDistributor();
  const islands = site.system?.islands ?? [];
  if (islands.length === 0) return null;
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[13px] font-medium tracking-[0.16em] ${className}`}>
      <span aria-hidden="true" className="speed-stripes h-3 w-7 opacity-80" />
      <span className="sr-only">Serving </span>
      {islands.map((island, idx) => (
        <span key={island.code} className="inline-flex items-center gap-3">
          {idx > 0 ? (
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
          ) : null}
          <abbr title={island.name} className="no-underline">
            {island.code}
          </abbr>
        </span>
      ))}
    </p>
  );
}
