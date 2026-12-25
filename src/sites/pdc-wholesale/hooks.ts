import { createContext, useContext, useEffect } from "react";
import { useLocation } from "react-router";

/** One question about one thing. */
export interface Ask {
  title: string;
  about: [label: string, value: string][];
  question?: string;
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
