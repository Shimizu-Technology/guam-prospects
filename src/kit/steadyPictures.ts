import { savingData } from "./warmPhotos";

/**
 * Two things every concept needs on a weak signal, for every picture on the page however it's drawn:
 * - Pictures below the first screen are fetched as soon as the page has opened, not when they're
 *   scrolled to, so nobody scrolls or taps into empty space.
 * - A picture that failed is asked for again. Browsers never do that by themselves.
 */
const WAITS = [1_000, 3_000, 8_000, 20_000];

/** Pictures in the page now or a tap away, not the crops meant for other screens. */
const isShown = (img: HTMLImageElement) => img.getClientRects().length > 0;

/**
 * Safari answers a second ask for the same address with the first failure and never goes back to the network, so each
 * new try ends in its own #. That part never leaves the phone: the server and the cache see the same file.
 */
const anew = (url: string, tried: number) => (/^(data|blob):/.test(url) ? url : `${url.replace(/#again-\d+$/, "")}#again-${tried}`);
const anewSet = (set: string, tried: number) => set.replace(/(^\s*|,\s+)([^\s,]+)/g, (_, before: string, url: string) => before + anew(url, tried));

export function steadyPictures(): () => void {
  const tries = new WeakMap<HTMLImageElement, number>();
  const failed = new WeakSet<HTMLImageElement>();
  const timers = new Set<number>();
  const later = (run: () => void, ms: number) => {
    const timer = window.setTimeout(() => {
      timers.delete(timer);
      run();
    }, ms);
    timers.add(timer);
  };

  let asked = 0;
  const askAgain = (img: HTMLImageElement) => {
    if (!failed.delete(img) || !img.isConnected) return;
    asked += 1;
    // The <picture> picks its source again on each of these, but fetches once, after the last.
    for (const from of [...(img.parentElement instanceof HTMLPictureElement ? img.parentElement.querySelectorAll("source") : []), img]) {
      if (from.srcset) from.srcset = anewSet(from.srcset, asked);
    }
    const src = img.getAttribute("src");
    if (src) img.setAttribute("src", anew(src, asked));
  };
  const onError = (e: Event) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const tried = tries.get(img) ?? 0;
    const wait = WAITS[tried];
    failed.add(img);
    if (wait === undefined) return;
    tries.set(img, tried + 1);
    later(() => askAgain(img), wait);
  };
  const onLoad = (e: Event) => {
    if (!(e.target instanceof HTMLImageElement)) return;
    tries.delete(e.target);
    failed.delete(e.target);
  };
  const onOnline = () => {
    for (const img of document.images) {
      if (!failed.has(img)) continue;
      tries.delete(img);
      askAgain(img);
    }
  };

  let opened = false;
  let due = false;
  const fetchRest = () => {
    due = false;
    document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
      if (isShown(img)) img.loading = "eager";
    });
  };
  const soon = () => {
    if (!opened || due) return;
    due = true;
    later(fetchRest, 250);
  };
  // The first screen's own pictures go first.
  const onOpened = () =>
    later(() => {
      opened = true;
      soon();
    }, 600);
  const changes = new MutationObserver(soon);
  if (!savingData()) {
    changes.observe(document.body, { childList: true, subtree: true });
    if (document.readyState === "complete") onOpened();
    else window.addEventListener("load", onOpened, { once: true });
  }

  // Neither event bubbles, so they're caught on the way down.
  document.addEventListener("error", onError, true);
  document.addEventListener("load", onLoad, true);
  window.addEventListener("online", onOnline);
  return () => {
    changes.disconnect();
    timers.forEach((timer) => window.clearTimeout(timer));
    window.removeEventListener("load", onOpened);
    document.removeEventListener("error", onError, true);
    document.removeEventListener("load", onLoad, true);
    window.removeEventListener("online", onOnline);
  };
}
