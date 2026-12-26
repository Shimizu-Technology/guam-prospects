import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { useLocation } from "react-router";

/** One question about one thing. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question?: string;
  /** Where this item can be cut to order. */
  cut?: string;
}
export const AskContext = createContext<(ask: Ask) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/** Follows #room links, including from another page. */
export function useRoomLinks() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);
}

/** The header owns the menu; the search page has its own button for it. */
export const MenuContext = createContext<{ open: boolean; setOpen: (open: boolean) => void }>({ open: false, setOpen: () => {} });
export const useMenu = () => useContext(MenuContext);
/** Safari doesn't focus a tapped button, and focus has to come back to it. */
export function openMenu(e: MouseEvent<HTMLElement>, setOpen: (open: boolean) => void) {
  e.currentTarget.focus({ preventScroll: true });
  setOpen(true);
}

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

const WIDE = "(min-width: 900px)";
/** Room for the list of shelves beside the items. */
export const useWide = () =>
  useSyncExternalStore(
    (changed) => {
      const wide = window.matchMedia(WIDE);
      wide.addEventListener("change", changed);
      return () => wide.removeEventListener("change", changed);
    },
    () => window.matchMedia(WIDE).matches,
  );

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
