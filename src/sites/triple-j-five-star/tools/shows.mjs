/** One search result as a short line: "=" when every word was a name here, "~" for the closest, "+" for more that come close. */
export const shows = (a) =>
  [
    a.asksFirst && "asks first",
    a.named.length + a.closest.length > 0 && (a.whole ? `= ${a.named.join(" ")}${a.closest.length ? ` + ${a.closest.join(" ")}` : ""}` : `~ ${[...a.named, ...a.closest].join(" ")}`),
    a.also.length > 0 && `also ${a.also.join(", ")}`,
    a.missing && "no row",
    a.named.length + a.closest.length === 0 && !a.missing && "none",
    a.start && "start from the ten",
    a.unsure && (a.why === "diet" ? "can't tell" : a.why === "no" ? "unclear no" : "for sales"),
    a.browse && "browsing",
    a.helps && "can help",
    a.part && `can't tell ${a.part}`,
    a.gone && `left ${a.gone}`,
    a.without?.length > 0 && `left out ${a.without.map((item) => item.id).join(" ")}`,
    a.noDish?.length > 0 && `left out the dish ${a.noDish.join(", ")}`,
    a.trim && "trim",
    a.bare && "raw only",
    a.typed.undish.size > 0 && `without ${[...a.typed.undish].join(", ")}`,
    a.boneless && "bones",
    a.fresh && "fresh or frozen",
    a.cooking && "no episodes",
    a.noBeef && "no beef",
    a.allCab && "all angus",
    a.island && `on ${a.island}`,
    a.either && `wants or not: ${a.either.what}`,
    a.see && `see ${a.see}`,
  ]
    .filter(Boolean)
    .join("; ");
