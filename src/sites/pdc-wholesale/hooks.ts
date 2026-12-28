import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import type { Draft } from "./ourWords";
import type { Picked } from "./picked";

/**
 * The question sheet a buyer left for the cutting form, by the sheet's own step in the history. Back lands on that step,
 * and the sheet opens again as they left it: the shared sheet keeps their words, and this keeps what it was about.
 */
export const leftFor = new Map<string, Ask>();
export const sheetStep = (): string | undefined => window.history.state?.kitSheet;

/** One question about one thing. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question?: string;
  /** Offered under what they typed, and added only if they tap it. */
  suggest?: string;
  /** The question is theirs, so taking the item off never takes it out, even when it reads like ours. */
  typed?: boolean;
  /** There's no item on it to take off. */
  built?: boolean;
  /** For the cutting form: the question box as it was last left. */
  draft?: Draft;
  /** For the cutting form: the box as they leave it when the sheet closes, or nothing once they're done with it. */
  keep?: (draft: Draft | undefined) => void;
  /** Which row or cut it's about. Several rows can share a name, so the name on the sheet can't say. */
  picked?: Picked;
  /** Where this item can be cut to order. */
  cut?: string;
}
export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** The header owns the menu; the search page has its own button for it. */
export const MenuContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({ open: false, setOpen: () => {} });
export const useMenu = () => useContext(MenuContext);
/**
 * The open menu is a step of its own in the history, as the sheet is, so Back closes it and stays on the page.
 * Returns the way out for Close and Escape. Links in the menu replace the step instead.
 */
export function useMenuStep(onClose: () => void) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    let ours = false;
    // Deferred so a mount that is undone at once (StrictMode) never touches history.
    const timer = window.setTimeout(() => {
      if (!window.history.state?.pdcMenu) window.history.pushState({ ...window.history.state, pdcMenu: true }, "");
      ours = true;
    });
    const onPop = () => ours && !window.history.state?.pdcMenu && close.current();
    window.addEventListener("popstate", onPop);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("popstate", onPop);
    };
  }, []);
  return useCallback(() => (window.history.state?.pdcMenu ? window.history.back() : close.current()), []);
}

/** True once the page's opening (or its header) has scrolled away. */
export function useScrolledPast() {
  const { pathname } = useLocation();
  const [past, setPast] = useState(false);
  useEffect(() => {
    const site = "[data-site='pdc-wholesale']";
    const opening = document.querySelector(`${site} .hero`) ?? document.querySelector(`${site} .hd`);
    if (!opening) return;
    const watch = new IntersectionObserver(([entry]) => setPast(entry ? !entry.isIntersecting && entry.boundingClientRect.top < 0 : false));
    watch.observe(opening);
    return () => watch.disconnect();
  }, [pathname]);
  return past;
}
