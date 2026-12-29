/** Settles when a picture is here and unpacked, so it can move without a gap (true), or when it has failed (false). */
export function settled(img: HTMLImageElement): Promise<boolean> {
  if (img.complete && img.naturalWidth > 0) return img.decode().then(() => true, () => true);
  if (img.complete && img.currentSrc) return Promise.resolve(false);
  return new Promise((done) => {
    const end = (e: Event) => {
      img.removeEventListener("load", end);
      img.removeEventListener("error", end);
      if (e.type === "error") done(false);
      else void img.decode().then(() => done(true), () => done(true));
    };
    img.addEventListener("load", end);
    img.addEventListener("error", end);
  });
}

/** Settles only once the picture is here. One that failed is asked for again by the kit, so it may still come. */
export function arrived(img: HTMLImageElement): Promise<void> {
  if (img.complete && img.naturalWidth > 0) return img.decode().catch(() => undefined);
  return new Promise((done) => img.addEventListener("load", () => void img.decode().then(done, () => done()), { once: true }));
}

const within = (ms: number) => new Promise<boolean>((done) => window.setTimeout(() => done(false), ms));

/** How long a full glass waits for the small pictures it pours with. */
const LATE = 4000;

/**
 * How this glass can be shown full: poured when every part of the pour is here, or as the plain photograph when one of
 * them failed or never came. It waits for the photograph itself for as long as that takes. With `by`, a time on the
 * page's clock, the parts have until then.
 */
export async function howToFill(glass: HTMLElement, by?: number): Promise<"pour" | "still"> {
  const parts = Promise.all([...glass.querySelectorAll("img")].map(settled)).then((here) => here.every(Boolean));
  await arrived(glass.querySelector<HTMLImageElement>(".pg-rise img")!);
  return (await Promise.race([parts, within(by === undefined ? LATE : by - performance.now())])) ? "pour" : "still";
}

/** Settles when a station has something to stand there with: its glass, of ice or full, and the logo or name on it. */
async function ready(station: HTMLElement): Promise<void> {
  const [ice, ...rest] = [...station.querySelectorAll<HTMLImageElement>(".pg-glass > picture > img")];
  const full = station.querySelector<HTMLImageElement>(".pg-rise img");
  if (!ice || !full) return;
  await Promise.all([Promise.race([arrived(ice), arrived(full)]), ...rest.map(settled)]);
}

/** Settles when a station can take the last drink's place: once it's ready, or when time is up, with whatever it has. */
export async function canStand(station: HTMLElement, by: number): Promise<void> {
  await Promise.race([ready(station), within(by - performance.now())]);
}
