/** Small things worth remembering for one visit. Private windows can refuse storage, so memory comes first. */
/** What's in the search box on the cuts page. */
export const SEARCH = "five-star-search";
const memory = new Map<string, string>();

export function kept(key: string): string | null {
  try {
    return memory.get(key) ?? window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}
export function keep(key: string, value: string) {
  memory.set(key, value);
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Memory has it until the page is reloaded.
  }
}
