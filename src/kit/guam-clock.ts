import { useEffect, useState } from "react";

/** Guam keeps UTC+10 all year, so its clock is a fixed step from any visitor's. */
export interface GuamNow {
  /** 2026-12-31 */
  date: string;
  /** 0 is Sunday. */
  weekday: number;
  /** Whole minutes since midnight. */
  minutes: number;
}

export function guamNow(at = Date.now()): GuamNow {
  const d = new Date(at + 10 * 3600_000);
  return { date: d.toISOString().slice(0, 10), weekday: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

/** The time on Guam, kept right while the page stays open and when a buyer comes back to the tab. */
export function useGuamNow(): GuamNow {
  const [now, setNow] = useState(() => guamNow());
  useEffect(() => {
    const update = () =>
      setNow((last) => {
        const next = guamNow();
        return next.minutes === last.minutes && next.date === last.date ? last : next;
      });
    const timer = window.setInterval(update, 15_000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);
  return now;
}
