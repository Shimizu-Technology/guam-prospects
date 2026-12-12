import type { CSSProperties } from "react";
import type { SystemSheet } from "../types";

/**
 * A sheet code as a small label: the logo's speed stripes in the sheet's color, then
 * the code. On dark grounds a dark tag gets a hairline so it doesn't disappear.
 */
export function SheetTag({
  sheet,
  onDark = false,
  size = "md",
}: {
  sheet: Pick<SystemSheet, "code" | "color" | "onColor">;
  onDark?: boolean;
  size?: "sm" | "md";
}) {
  const style = { "--tag": sheet.color, "--tag-on": sheet.onColor } as CSSProperties;
  return (
    <span className="inline-flex shrink-0 items-stretch" style={style}>
      <span
        aria-hidden="true"
        className={`speed-stripes ${size === "sm" ? "w-3" : "w-[18px]"} ${onDark ? "text-white/55" : "text-[var(--tag)]"}`}
      />
      <span
        className={`font-mono font-medium uppercase tracking-[0.1em] ${
          size === "sm" ? "px-1 text-[10.5px] leading-[17px]" : "px-1.5 text-[12px] leading-[21px]"
        } rounded-[1px] bg-[var(--tag)] text-[var(--tag-on)] ${onDark ? "ring-1 ring-white/25" : ""}`}
      >
        {sheet.code}
      </span>
    </span>
  );
}
