export type Island = "guam" | "cnmi";
const KEY = "mbi-island";

/** The office this visitor asked last time, if the browser lets us keep it. */
export function rememberedIsland(): Island | null {
  try {
    const kept = window.localStorage.getItem(KEY);
    return kept === "guam" || kept === "cnmi" ? kept : null;
  } catch {
    return null;
  }
}

export function rememberIsland(island: Island): void {
  try {
    window.localStorage.setItem(KEY, island);
  } catch {
    // Private windows may refuse. The choice still holds until the page is closed.
  }
}
