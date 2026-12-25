import { PADS, type PadId } from "../data";

interface SixPadIndexProps {
  selectedPad: PadId | "all";
  onSelect: (pad: PadId) => void;
  counts?: Partial<Record<PadId, number>>;
}

export function SixPadIndex({ selectedPad, onSelect, counts }: SixPadIndexProps) {
  return (
    <div className="eg-strip-bar" role="group" aria-label="Six-pad program index">
      {PADS.map((pad) => {
        const active = selectedPad === pad.id;
        return (
          <button
            key={pad.id}
            type="button"
            className="eg-pad-btn"
            aria-pressed={active}
            onClick={() => onSelect(pad.id)}
          >
            <span className="eg-pad-swatch" style={{ background: pad.color }} aria-hidden="true" />
            <span className="eg-mono" style={{ fontSize: "0.72rem", color: "var(--eg-muted)" }}>
              PAD {pad.code}
              {counts?.[pad.id] != null ? ` · ${counts[pad.id]}` : ""}
            </span>
            <strong style={{ fontSize: "0.9375rem", lineHeight: 1.15 }}>{pad.label}</strong>
          </button>
        );
      })}
    </div>
  );
}
