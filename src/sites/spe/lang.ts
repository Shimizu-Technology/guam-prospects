import { createContext, useContext, useLayoutEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import type { Pair } from "./copy";
import type { GoodsId } from "./art/Goods";
import { words } from "./Words";

export type Lang = "en" | "ja";

/**
 * What the inquiry is about: the product line they tapped, a product by name, or a topic.
 * `text` is whatever they typed, even one word, and is the question as it stands. `offer`: a plain question about a product would fit it.
 * `close`: the line only comes closest to what they typed, and the form and the message say so.
 * `crate`: its drawing shows something they ruled out, so a plain crate stands in for it.
 * `as`: the card also covers something they ruled out, so it goes by what they asked for: "udon, no soba" is Udon.
 * `bare` and `brief`: the line's own name, or what is printed under it, names the thing ruled out and is left off.
 */
export type Subject = { line: GoodsId; text?: string; close?: true; crate?: true; as?: string; bare?: true; brief?: true } | { product: string } | { topic: "general" | "opening"; text?: string; offer?: "food" | "goods" };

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

/** What the page keeps beside the address: a search too long to go in it. */
export const stateNow = () => (window.history.state as { usr?: { q?: string } } | null)?.usr ?? null;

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
    // A step of its own, so Back returns to the language before.
    setParams(now, { state: stateNow() });
  }

  return { lang, setLang };
}

