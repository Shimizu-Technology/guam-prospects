import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import type { Pair } from "./copy";
import type { GoodsId } from "./art/Goods";

export type Lang = "en" | "ja";

/** What the inquiry is about: a product line (and the buyer's own word for it), a product by name, or a topic. */
export type Subject = { line: GoodsId; word?: string } | { product: string } | { topic: "general" | "opening" };

interface SiteState {
  lang: Lang;
  setLang: (next: Lang) => void;
  ask: (subject: Subject) => void;
}

export const SiteContext = createContext<SiteState>({ lang: "en", setLang: () => {}, ask: () => {} });

/** Marked strings break only at "|": a word joiner stops browsers breaking after a middle dot. */
const breakable = (text: string) =>
  (text.includes("|") ? text.replaceAll("・", "・\u2060").replaceAll("・\u2060|", "・|").replaceAll("|", "\u200b") : text).replaceAll("問い合わせ", "問\u2060い\u2060合\u2060わ\u2060せ");

/** `t()` picks the language; "|" in Japanese becomes a place where the line may break. */
export function useSite() {
  const state = useContext(SiteContext);
  const t = (pair: Pair) => (state.lang === "ja" ? breakable(pair.ja) : pair.en);
  const plain = (pair: Pair) => pair[state.lang].replaceAll("|", "");
  return { ...state, t, plain };
}

const preferred = (): Lang => (navigator.language.toLowerCase().startsWith("ja") ? "ja" : "en");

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
    setParams(
      (now) => {
        now.set("lang", next);
        return now;
      },
      { replace: true },
    );
  }

  return { lang, setLang };
}

