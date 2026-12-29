import { createContext, useContext, useEffect, useState } from "react";
import type { Item, Page } from "./menu";
import { orderClock, type OrderClock } from "./order-clock";

/** Guam's clock, refreshed as each minute turns and when the tab comes back into view. */
export function useGuamClock(): OrderClock {
  const [clock, setClock] = useState(() => orderClock(new Date()));
  useEffect(() => {
    let timer = 0;
    const tick = () => {
      window.clearTimeout(timer);
      setClock(orderClock(new Date()));
      timer = window.setTimeout(tick, 60_000 - (Date.now() % 60_000) + 50);
    };
    const onShow = () => {
      if (document.visibilityState === "visible") tick();
    };
    tick();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, []);
  return clock;
}

let painted = false;

/**
 * False until the first screen has been drawn, then true for the rest of the visit. Pictures
 * below the first screen wait for it, so they never compete with the opening line on a slow phone.
 */
export function useFirstPaint(): boolean {
  const [ready, setReady] = useState(painted);
  useEffect(() => {
    if (painted) return;
    let timer = 0;
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => {
        painted = true;
        setReady(true);
      }, 60);
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

export type Asking =
  | { kind: "item"; item: Item; /** Asked from the kitchen list, so the question is how many and which days. */ kitchen?: boolean; /** What they typed to find it. */ typed?: string; /** The words after which they said they do want this one. */ wanted?: string; /** The row was near what they typed, not the thing itself. */ closest?: boolean }
  | { kind: "size"; size: string; servings: string; stock?: string; ahead: string; typed?: string }
  | { kind: "supply"; typed?: string }
  | { kind: "search"; words: string; page: Page };

export interface Shop {
  /** The time on Guam. */
  now: OrderClock;
  ask: (about: Asking) => void;
}

export const ShopContext = createContext<Shop | null>(null);

export function useShop(): Shop {
  const shop = useContext(ShopContext);
  if (!shop) throw new Error("useShop needs ShopContext");
  return shop;
}
