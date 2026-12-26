/** One search result as a short line: "=" when every word was a name here, "~" for the closest, "+" for more that come close. */
export const shows = (a) =>
  [
    a.asksFirst && "asks first",
    a.named.length + a.closest.length > 0 && (a.whole ? `= ${a.named.join(" ")}${a.closest.length ? ` + ${a.closest.join(" ")}` : ""}` : `~ ${[...a.named, ...a.closest].join(" ")}`),
    a.also.length > 0 && `also ${a.also.join(", ")}`,
    a.missing && "no row",
    a.named.length + a.closest.length === 0 && !a.missing && "none",
    a.start && "start from the ten",
    a.unsure && "can't tell",
    a.boneless && "bones",
    a.fresh && "fresh or frozen",
    a.cooking && "no episodes",
    a.noBeef && "no beef",
    a.allCab && "all angus",
    a.island && `on ${a.island}`,
    a.see && `see ${a.see}`,
  ]
    .filter(Boolean)
    .join("; ");
