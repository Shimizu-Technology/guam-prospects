/** What the buyer said no to (?no=...), each in the words they typed. */
export const refused = (search: string) => new URLSearchParams(search).getAll("no");

/**
 * Where a link or button goes. What the buyer ruled out goes along, so it stays ruled out until they clear it.
 * `no` is what they've ruled out so far, and `place` is where they said they are.
 */
export function onward(to: string, no: readonly string[], place?: string): string {
  const [rest = "", hash] = to.split("#");
  const [path = "", search] = rest.split("?");
  const params = new URLSearchParams(search);
  for (const words of no) if (!params.getAll("no").includes(words)) params.append("no", words);
  if (place) params.set("place", place);
  const next = params.toString();
  return `${path}${next && `?${next}`}${hash ? `#${hash}` : ""}`;
}

/** The whole list again, from a search. When the search ruled something out, that joins what they ruled out before. */
export function wholeList(next: URLSearchParams, typed: string, refuses: boolean) {
  for (const name of ["q", "show", "first"]) next.delete(name);
  if (refuses && !next.getAll("no").includes(typed)) next.append("no", typed);
}
