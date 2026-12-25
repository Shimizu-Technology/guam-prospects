/** Guam is UTC+10 all year, with no daylight saving. */
export function guamHour(now: Date): number {
  return (now.getUTCHours() + 10) % 24;
}

/** Which of the table's six hours a clock hour belongs to. */
export function tableHour(hour: number): number {
  if (hour < 3) return 5; // after closing
  if (hour < 6) return 0; // before dawn
  if (hour < 11) return 1; // breakfast
  if (hour < 14) return 2; // lunch
  if (hour < 18) return 3; // afternoon
  if (hour < 22) return 4; // dinner
  return 5;
}

/** The hour on the table when the page opens: whatever time it is on Guam. */
export const currentTable = (): number => tableHour(guamHour(new Date()));
