import { getPrivateImage } from "../../lib/privateAssets";
import { savingData, warmPhotos } from "../../kit/warmPhotos";
import { SHEETS, SLUG, TALL, TALL_SIZES, type Sheet } from "./data";
import { lightFor } from "./peel/light";
import { STICKERS } from "./peel/stickers";

/** Longer than the kit's second pause. A picture that failed and isn't being asked for again by then won't be: the kit counts by address, and may have stopped already. */
const NO_MORE = 8_000;

/**
 * Resolves once every picture in here is down and unpacked, so showing it can't flash. The kit asks again for one that failed, and this waits for that.
 * After `tries` failures of the same picture, or once nobody asks for it any more, it rejects and stops listening.
 */
export async function whole(inside: Element, tries = Infinity): Promise<void> {
  const off = new AbortController();
  const one = (img: HTMLImageElement) =>
    new Promise<void>((done, fail) => {
      let failed = 0;
      let timer = 0;
      off.signal.addEventListener("abort", () => window.clearTimeout(timer));
      const look = () => {
        if (img.complete && img.naturalWidth) img.decode().then(done, () => done());
      };
      const miss = () => {
        failed += 1;
        const lost = () => fail(new Error("A picture didn't load"));
        if (failed >= tries) return lost();
        if (tries === Infinity) return;
        window.clearTimeout(timer);
        // While it's being fetched it isn't complete, however slow that is.
        timer = window.setTimeout(() => img.complete && !img.naturalWidth && lost(), NO_MORE);
      };
      img.addEventListener("load", look, { signal: off.signal });
      img.addEventListener("error", miss, { signal: off.signal });
      look();
    });
  try {
    await Promise.all([...inside.querySelectorAll("img")].map(one));
  } finally {
    off.abort();
  }
}

/** Held, or the browser may drop a picture nobody shows. */
const held = new Map<string, HTMLElement>();

function fetchOne(key: string, make: () => HTMLImageElement): Promise<unknown> {
  if (held.has(key)) return Promise.resolve();
  const img = make();
  const holder = img.parentElement ?? img;
  return new Promise<void>((done) => {
    img.onload = () => {
      held.set(key, holder);
      done();
    };
    // Tried again when its turn comes round, or when someone chooses it.
    img.onerror = () => done();
  });
}

function food(sheet: Sheet): HTMLImageElement {
  const picture = document.createElement("picture");
  const add = (srcset: string, type: string, sizes: string, media = "") => picture.append(Object.assign(document.createElement("source"), { media, type, sizes, srcset }));
  getPrivateImage(SLUG, `${sheet.art}-phone`)?.srcSets.forEach((s) => add(s.srcSet, s.type, TALL_SIZES, TALL));
  const wide = getPrivateImage(SLUG, `${sheet.art}-wide`);
  wide?.srcSets.forEach((s) => add(s.srcSet, s.type, "100vw"));
  const img = document.createElement("img");
  img.fetchPriority = "low";
  picture.append(img);
  if (wide) img.src = wide.src;
  return img;
}
const plain = (src: string) => () => Object.assign(new Image(), { fetchPriority: "low", src });

const fetchSheet = (s: Sheet) => {
  const light = lightFor(s.art);
  return Promise.all([
    getPrivateImage(SLUG, `${s.art}-wide`) ? fetchOne(s.art, () => food(s)) : null,
    fetchOne(s.id, plain(STICKERS[s.id])),
    light ? fetchOne(light, plain(light)) : null,
  ]);
};

/** What a hand is likely to choose next: the sticker to the right, the one after it, the one to the left, and on outward. */
const TURNS = [0, 1, 2, -1, 3, -2, 4];

/**
 * Fetches the sheets nobody has chosen yet, two at a time and nearest first, so on a weak signal the likeliest isn't sharing the line with six others.
 * `now` says which sheet is chosen, and each turn asks again. After the seven come the pictures for the Price sheets page.
 */
export function fetchAhead(now: () => Sheet): () => void {
  if (savingData()) return () => {};
  let stopped = false;
  let timer = 0;
  let after = () => {};
  const begun = new Set<Sheet>();
  const lane = async () => {
    for (;;) {
      const at = SHEETS.indexOf(now());
      const next = TURNS.map((by) => SHEETS[(at + by + SHEETS.length) % SHEETS.length] as Sheet).find((s) => !begun.has(s));
      if (stopped || !next) return;
      begun.add(next);
      await fetchSheet(next);
    }
  };
  const run = async () => {
    await Promise.all([lane(), lane()]);
    if (!stopped) after = warmPhotos(SLUG, SHEETS.map((s) => ({ name: `${s.art}-wide` })));
  };
  const go = () => (timer = window.setTimeout(() => void run(), 300));
  if (document.readyState === "complete") go();
  else window.addEventListener("load", go, { once: true });
  return () => {
    stopped = true;
    after();
    window.clearTimeout(timer);
    window.removeEventListener("load", go);
  };
}
