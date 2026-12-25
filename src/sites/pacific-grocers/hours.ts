import { useEffect, useState } from "react";

export interface WarehouseStatus {
  open: boolean;
  label: string;
  detail: string;
  timeLabel: string;
}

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
      return { open: true, label: "Open now", detail: "Closes at 5:00\u00a0pm", timeLabel };
    }
    if (mins < 480) {
      return { open: false, label: "Closed now", detail: "Opens today at 8:00\u00a0am", timeLabel };
    }
    return {
      open: false,
      label: "Closed now",
      detail: day === 5 ? "Opens Saturday at 8:00\u00a0am" : "Opens tomorrow at 8:00\u00a0am",
      timeLabel,
    };
  }

  if (day === 6) {
    if (mins >= 480 && mins < 720) {
      return { open: true, label: "Open now", detail: "Closes at 12:00\u00a0pm", timeLabel };
    }
    if (mins < 480) {
      return { open: false, label: "Closed now", detail: "Opens today at 8:00\u00a0am", timeLabel };
    }
    return { open: false, label: "Closed now", detail: "Opens Monday at 8:00\u00a0am", timeLabel };
  }

  return { open: false, label: "Closed now", detail: "Opens Monday at 8:00\u00a0am", timeLabel };
}

export function useWarehouseStatus(): WarehouseStatus {
  const [status, setStatus] = useState<WarehouseStatus>(() => getWarehouseStatus());

  useEffect(() => {
    const id = window.setInterval(() => setStatus(getWarehouseStatus()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  return status;
}
