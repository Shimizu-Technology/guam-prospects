import { useEffect, useState } from "react";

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
export function getWarehouseStatus(now: Date = new Date()): WarehouseStatus {
  const chst = new Date(now.getTime() + 10 * 60 * 60 * 1000);
  const day = chst.getUTCDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const hour = chst.getUTCHours();
  const minute = chst.getUTCMinutes();
  const mins = hour * 60 + minute;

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

export function useWarehouseStatus(): WarehouseStatus {
  const [status, setStatus] = useState<WarehouseStatus>(() => getWarehouseStatus());

  useEffect(() => {
    const id = window.setInterval(() => setStatus(getWarehouseStatus()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return status;
}
