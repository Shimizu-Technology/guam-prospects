import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import type { Pair } from "./copy";
import type { GoodsId } from "./art/Goods";
import { words } from "./Words";

export type Lang = "en" | "ja";

/**
 * What the inquiry is about: a product line, a product by name, or a topic.
 * `word` is the buyer's own name for the thing. `text` is everything they typed, and becomes the message; `brief` text is only a few words, so it gets one fixed line under it.
 */
export type Subject = { line: GoodsId; word?: string; sized?: boolean; text?: string; brief?: boolean } | { product: string } | { topic: "general" | "opening"; text?: string; brief?: boolean };

interface SiteState {
  lang: Lang;
  setLang: (next: Lang) => void;
  ask: (subject: Subject) => void;
}

export const SiteContext = createContext<SiteState>({ lang: "en", setLang: () => {}, ask: () => {} });

/** `t()` is for the page, with its line breaks in place. `plain()` is the bare text, for attributes, titles and messages. */
export function useSite() {
  const state = useContext(SiteContext);
  const t = (pair: Pair, values?: Record<string, string>) => words(pair[state.lang], state.lang === "ja", values);
  const plain = (pair: Pair) => pair[state.lang].replaceAll("|", "");
  return { ...state, t, plain };
}

const preferred = (): Lang => (navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en");

/** The address as it is this moment. The router's copy can be a render behind, and a search typed just before would be lost. */
export const addressNow = () => new URLSearchParams(window.location.search);

const ANCHOR = 120;

/**
 * The language lives in the address (`?lang=ja`), so a link keeps it. Text runs to different
 * lengths in each language, so a switch notes which section is under the header and how far
 * through it the reader is, and puts that same point back afterwards.
 */
export function useLanguage() {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("lang");
  const lang: Lang = wanted === "ja" || wanted === "en" ? wanted : preferred();
  const place = useRef<{ name: string; through: number } | null>(null);

  useLayoutEffect(() => {
    document.documentElement.lang = lang;
    const kept = place.current;
    place.current = null;
    if (kept) {
      const section = document.querySelector<HTMLElement>(`[data-place="${kept.name}"]`);
      if (section) {
        const box = section.getBoundingClientRect();
        window.scrollBy(0, box.top + box.height * kept.through - ANCHOR);
      }
    }
    return () => {
      document.documentElement.lang = "en";
    };
  }, [lang]);

  function setLang(next: Lang) {
    if (next === lang) return;
    if (window.scrollY > 40) {
      const sections = [...document.querySelectorAll<HTMLElement>("[data-place]")];
      const current = sections.filter((el) => el.getBoundingClientRect().top <= ANCHOR).pop();
      if (current) {
        const box = current.getBoundingClientRect();
        place.current = { name: current.dataset.place!, through: (ANCHOR - box.top) / box.height };
      }
    }
    const now = addressNow();
    now.set("lang", next);
    setParams(now, { replace: true });
  }

  return { lang, setLang };
}

