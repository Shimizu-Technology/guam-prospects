import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router";
import { DRINKS, type Drink } from "./data";

const N = DRINKS.length;
export const at = (slot: number): Drink => DRINKS[((slot % N) + N) % N]!;
const START = DRINKS.findIndex((d) => d.id === "pepsi");

function readAddress(search: string) {
  const params = new URLSearchParams(search);
  const wanted = DRINKS.findIndex((d) => d.id === params.get("drink"));
  return { behind: params.get("side") === "behind", index: wanted < 0 ? START : wanted };
}

/** The same drink, the short way round: the rail loops, so a slot is any whole number. */
function nearest(slot: number, index: number): number {
  let step = index - (((slot % N) + N) % N);
  if (step > N / 2) step -= N;
  if (step < -N / 2) step += N;
  return slot + step;
}

interface Side {
  behind: boolean;
  slot: number;
}
function addressOf({ behind, slot }: Side): URLSearchParams {
  const out = new URLSearchParams(window.location.search);
  if (behind) out.set("side", "behind");
  else out.delete("side");
  if (out.has("drink") || at(slot) !== DRINKS[START]) out.set("drink", at(slot).id);
  return out;
}
const asSearch = (params: URLSearchParams) => (params.size > 0 ? `?${params}` : "");

/**
 * The counter's side and drink live in the address, so a link opens on them and Back turns it around.
 * The page moves at once and writes the address after, and only reads it again when someone else changed it.
 */
export function useCounter() {
  const [, setParams] = useSearchParams();
  const { search } = useLocation();
  const byBack = useNavigationType() === "POP";
  const [now, setNow] = useState<Side>(() => {
    const { behind, index } = readAddress(search);
    return { behind, slot: index };
  });
  const latest = useRef(now);
  const seen = useRef(search);

  const go = (next: Side, replace: boolean) => {
    latest.current = next;
    setNow(next);
    const params = addressOf(next);
    seen.current = asSearch(params);
    setParams(params, { replace });
  };

  useEffect(() => {
    if (search === seen.current || search !== window.location.search) return;
    const to = readAddress(search);
    const { behind, slot } = latest.current;
    // Back only turns the counter round. The drink picked on the other side stays.
    const keep = byBack && to.behind !== behind;
    latest.current = { behind: to.behind, slot: keep ? slot : nearest(slot, to.index) };
    const params = addressOf(latest.current);
    seen.current = keep ? asSearch(params) : search;
    setNow(latest.current);
    if (keep && seen.current !== search) setParams(params, { replace: true });
  }, [search, byBack, setParams]);

  return {
    behind: now.behind,
    slot: now.slot,
    drink: at(now.slot),
    flip: () => go({ behind: !latest.current.behind, slot: latest.current.slot }, false),
    choose: (slot: number) => go({ behind: latest.current.behind, slot }, true),
  };
}
