import type { GroupId } from "./data";

const LIST = "/american-bakery/bread";

/** The list of bread. `words` is a search to keep, such as "no brioche", so what it rules out stays ruled out until they clear it. */
export function breadAt(words = "", show?: GroupId): string {
  const params = new URLSearchParams();
  if (words) params.set("q", words);
  if (show) params.set("show", show);
  const search = params.toString();
  return search ? `${LIST}?${search}` : LIST;
}
