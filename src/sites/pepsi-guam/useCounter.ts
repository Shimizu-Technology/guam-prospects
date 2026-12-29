import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router";
import { DRINKS, type Drink } from "./data";

const N = DRINKS.length;
export const at = (slot: number): Drink => DRINKS[((slot % N) + N) % N]!;
const START = DRINKS.findIndex((d) => d.id === "pepsi");

function readAddress(search: string): number {
  const wanted = DRINKS.findIndex((d) => d.id === new URLSearchParams(search).get("drink"));
  return wanted < 0 ? START : wanted;
}

/** The same drink, the short way round: the rail loops, so a slot is any whole number. */
function nearest(slot: number, index: number): number {
  let step = index - (((slot % N) + N) % N);
  if (step > N / 2) step -= N;
  if (step < -N / 2) step += N;
  return slot + step;
}

/**
 * The drink on the counter lives in the address, so a link opens on it.
 * The page moves at once and writes the address after, and only reads it again when someone else changed it.
 */
export function useCounter() {
  const [, setParams] = useSearchParams();
  const { search } = useLocation();
  const [slot, setSlot] = useState(() => readAddress(search));
  const latest = useRef(slot);
  const seen = useRef(search);

  useEffect(() => {
    if (search === seen.current || search !== window.location.search) return;
    seen.current = search;
    latest.current = nearest(latest.current, readAddress(search));
    setSlot(latest.current);
  }, [search]);

  return {
    slot,
    drink: at(slot),
    choose: (to: number) => {
      latest.current = to;
      setSlot(to);
      const params = new URLSearchParams(window.location.search);
      if (params.has("drink") || at(to) !== DRINKS[START]) params.set("drink", at(to).id);
      seen.current = params.size > 0 ? `?${params}` : "";
      setParams(params, { replace: true });
    },
  };
}
