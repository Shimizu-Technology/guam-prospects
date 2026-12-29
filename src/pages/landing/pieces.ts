import { cards } from "virtual:cards";
import type { ShowcaseEntry } from "../showcaseFixtures";
import boat from "./boat.svg?no-inline";

/** What a concept brings to the opening: `card.json` beside the site, plus its drawing. */
export interface Card {
  /** The name people use, short enough to sit under the drawing. */
  label: string;
  kind: string;
  /** Behind the drawing, the water it stands in, and the words on that water. */
  sky: string;
  sea: string;
  ink: string;
  order: number;
  /** How much of the drawing is under the water, as a share of its height. Below zero, it flies. */
  sink: number;
  /** The first thing to try on that site, to follow "Open and". */
  hint: string;
  /** Why the site is built the way it is, for the few shown further down the page. */
  idea?: string;
  /** What we are to the business, on the few that aren't concepts. */
  mark?: "Family business" | "Client";
  art?: string;
  ratio?: number;
}

export interface Piece extends Omit<Card, "art" | "ratio"> {
  key: string;
  id: string;
  name: string;
  href: string;
  art: string;
  ratio: number;
  /** The picture is the site's phone screenshot, so it gets a phone around it. */
  phone: boolean;
  shot: boolean;
  /** On its own address, not a page of this one. */
  external: boolean;
  /** While searching: what matched, when the caption doesn't say. */
  note?: string;
}

/** For a concept with no card yet: our own colors, and its phone screenshot or a paper boat. */
const SPARE = [
  { sky: "#c7f2ed", sea: "#285b65", ink: "#ffffff" },
  { sky: "#285b65", sea: "#a4e7df", ink: "#101b29" },
  { sky: "#d7e2e1", sea: "#182a38", ink: "#ffffff" },
];

export function toPieces(entries: readonly ShowcaseEntry[]): Piece[] {
  return entries
    .map((entry, i) => {
      const card = cards[entry.card ?? entry.id];
      const drawn = card?.art !== undefined;
      const kind = card?.kind ?? entry.kind.replace(/\s*\bconcept$/i, "");
      return {
        ...SPARE[i % SPARE.length]!,
        order: 100 + i,
        sink: drawn ? 0.05 : entry.phone ? 0.16 : 0.1,
        hint: "look around",
        label: entry.name,
        ...card,
        kind: kind || "Website",
        key: `${entry.id}-${i}`,
        id: entry.id,
        name: entry.name,
        href: entry.href,
        art: card?.art ?? (entry.phone ? `/showcase/${entry.id}-phone-240.webp` : boat),
        ratio: card?.ratio ?? (entry.phone ? 0.52 : 1.667),
        phone: !drawn && entry.phone,
        shot: entry.phone,
        external: entry.external,
      };
    })
    .sort((a, b) => a.order - b.order);
}
