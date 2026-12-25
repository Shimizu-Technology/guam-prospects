import { createContext, useContext, useEffect, useState } from "react";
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
