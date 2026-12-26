import { useEffect, useState } from "react";

/** Which section of a long page is being read, for the bar that stays at its top. */
export function useHere(ids: readonly string[]): string {
  const [first, last] = [ids[0]!, ids.at(-1)!];
  const [here, setHere] = useState(first);
  const list = ids.join();
  useEffect(() => {
    const all = list.split(",");
    const inView = new Set<string>();
    // The section crossing a line a third of the way down is the one being read.
    const watch = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) if (isIntersecting) inView.add(target.id); else inView.delete(target.id);
        const found = all.find((id) => inView.has(id));
        // Between two sections it's still the one before. Above the first it's the first that's next.
        if (found) setHere(found);
        else if ((document.getElementById(first)?.getBoundingClientRect().top ?? 0) > 0) setHere(first);
        else if ((document.getElementById(last)?.getBoundingClientRect().top ?? 0) < 0) setHere(last);
      },
      { rootMargin: "-33% 0px -66% 0px" },
    );
    for (const id of all) {
      const section = document.getElementById(id);
      if (section) watch.observe(section);
    }
    return () => watch.disconnect();
  }, [list, first, last]);
  return here;
}
