import { useState } from "react";
import { useSearchParams } from "react-router";
import { DRINKS, type Drink } from "./data";

const N = DRINKS.length;
export const at = (slot: number): Drink => DRINKS[((slot % N) + N) % N]!;
const START = DRINKS.findIndex((d) => d.id === "pepsi");

/** The counter's side and drink live in the address, so a link opens on them and Back turns it around. */
export function useCounter() {
  const [params, setParams] = useSearchParams();
  const behind = params.get("side") === "behind";
  const wanted = DRINKS.findIndex((d) => d.id === params.get("drink"));
  const index = wanted < 0 ? START : wanted;

  // The rail loops, so remember which turn of it we are on and always take the short way round.
  const [slot, setSlot] = useState(index);
  const current = ((slot % N) + N) % N;
  let shown = slot;
  if (current !== index) {
    let step = index - current;
    if (step > N / 2) step -= N;
    if (step < -N / 2) step += N;
    shown = slot + step;
    setSlot(shown);
  }

  const write = (next: { side?: "behind" | null; drink?: string }, replace: boolean) =>
    setParams(
      (old) => {
        const out = new URLSearchParams(old);
        if (next.side !== undefined) {
          if (next.side) out.set("side", next.side);
          else out.delete("side");
        }
        if (next.drink) out.set("drink", next.drink);
        return out;
      },
      { replace },
    );

  return {
    behind,
    slot: shown,
    drink: at(shown),
    flip: () => write({ side: behind ? null : "behind" }, false),
    choose: (to: number) => {
      setSlot(to);
      write({ drink: at(to).id }, true);
    },
  };
}
