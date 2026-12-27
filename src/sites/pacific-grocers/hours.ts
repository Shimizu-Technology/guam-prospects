import { guamNow, useGuamNow, type GuamNow } from "../../kit/guam-clock.ts";

export interface WarehouseStatus {
  open: boolean;
  /** Always qualified as usual hours so holidays are never misrepresented. */
  stateLabel: string;
  detail: string;
  holidayNote: string;
  timeLabel: string;
}

const HOLIDAY_NOTE = "Call ahead on holidays.";

/**
 * Both Guam and Saipan observe Chamorro Standard Time (UTC+10) year-round
 * with no daylight saving time.
 * Published hours for both branches:
 *   Mon–Fri: 8:00 am – 5:00 pm
 *   Sat:     8:00 am – 12:00 pm
 *   Sun:     Closed
 */
export function getWarehouseStatus({ weekday: day, minutes: mins }: Pick<GuamNow, "weekday" | "minutes">): WarehouseStatus {
  const hour = Math.floor(mins / 60);
  const minute = mins % 60;
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? "am" : "pm";
  const timeLabel = `${h12}:${String(minute).padStart(2, "0")}\u00a0${ampm}`;

  if (day >= 1 && day <= 5) {
    if (mins >= 480 && mins < 1020) {
      return {
        open: true,
        stateLabel: "Usual hours · Open",
        detail: "Closes at 5:00\u00a0pm",
        holidayNote: HOLIDAY_NOTE,
        timeLabel,
      };
    }
    if (mins < 480) {
      return {
        open: false,
        stateLabel: "Usual hours · Closed",
        detail: "Opens today at 8:00\u00a0am",
        holidayNote: HOLIDAY_NOTE,
        timeLabel,
      };
    }
    return {
      open: false,
      stateLabel: "Usual hours · Closed",
      detail: day === 5 ? "Opens Saturday at 8:00\u00a0am" : "Opens tomorrow at 8:00\u00a0am",
      holidayNote: HOLIDAY_NOTE,
      timeLabel,
    };
  }

  if (day === 6) {
    if (mins >= 480 && mins < 720) {
      return {
        open: true,
        stateLabel: "Usual hours · Open",
        detail: "Closes at 12:00\u00a0pm",
        holidayNote: HOLIDAY_NOTE,
        timeLabel,
      };
    }
    if (mins < 480) {
      return {
        open: false,
        stateLabel: "Usual hours · Closed",
        detail: "Opens today at 8:00\u00a0am",
        holidayNote: HOLIDAY_NOTE,
        timeLabel,
      };
    }
    return {
      open: false,
      stateLabel: "Usual hours · Closed",
      detail: "Opens Monday at 8:00\u00a0am",
      holidayNote: HOLIDAY_NOTE,
      timeLabel,
    };
  }

  return {
    open: false,
    stateLabel: "Usual hours · Closed",
    detail: "Opens Monday at 8:00\u00a0am",
    holidayNote: HOLIDAY_NOTE,
    timeLabel,
  };
}

/** Kept right through noon, closing and midnight while the page stays open. */
export const useWarehouseStatus = (): WarehouseStatus => getWarehouseStatus(useGuamNow());

/** What "are you open now" is answered with. */
export function rightNow(at?: number): { lead: string; more: string } {
  const { open, detail } = getWarehouseStatus(guamNow(at));
  return { lead: open ? "Usually open now." : "Usually closed now.", more: `${detail}.` };
}
