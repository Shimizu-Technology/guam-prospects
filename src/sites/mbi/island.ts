export type Island = "guam" | "cnmi";
const KEY = "mbi-island";
/** For browsers that won't keep it. */
let kept: Island | null = null;

/** The office this visitor picked or wrote to last time, if the browser lets us keep it. */
export function rememberedIsland(): Island | null {
  try {
    const last = window.localStorage.getItem(KEY);
    return last === "guam" || last === "cnmi" ? last : kept;
  } catch {
    return kept;
  }
}

/** Only for an office they picked themselves or pressed Preview for. Opening a sheet and closing it again isn't a choice. */
export function rememberIsland(island: Island): void {
  kept = island;
  try {
    window.localStorage.setItem(KEY, island);
  } catch {
    // Private windows may refuse. The choice still holds until the page is closed.
  }
}
