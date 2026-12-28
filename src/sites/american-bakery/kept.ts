/** Small things worth remembering while someone looks around, like which cut they were on. */
export const kept = {
  get(key: string): string | null {
    try {
      return sessionStorage.getItem(`american-bakery-${key}`);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      sessionStorage.setItem(`american-bakery-${key}`, value);
    } catch {
      // Private windows can refuse. The page works the same without it.
    }
  },
};
