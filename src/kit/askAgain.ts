/**
 * When to ask again for a picture that failed. It counts by address, not by picture: a page can show one file in several
 * places, and a signal that comes and goes would otherwise start each of them over.
 */
export interface Clock {
  now: () => number;
  later: (run: () => void, ms: number) => number;
  cancel: (timer: number) => void;
  online: () => boolean;
}

/** The pause before each new try. */
export const PAUSES = [3_000, 6_000, 12_000, 24_000];
/** Never sooner than this after the last answer, even when the signal is back. */
export const APART = 3_000;
/** For one address, however often the signal comes and goes. An answer that arrives starts it over. */
export const MOST = 6;

interface Address<P> {
  tries: number;
  /** When it last failed. */
  at: number;
  timer: number | null;
  waiting: Set<P>;
}

export function askAgain<P>(ask: (pictures: P[], address: string) => void, clock: Clock) {
  const addresses = new Map<string, Address<P>>();
  const stop = (one: Address<P>) => {
    if (one.timer !== null) clock.cancel(one.timer);
    one.timer = null;
  };
  /** One timer for each address. A new one takes the old one's place. */
  const plan = (address: string, one: Address<P>, ms: number) => {
    stop(one);
    if (one.tries >= MOST) return;
    one.timer = clock.later(() => {
      one.timer = null;
      // With no signal it would only fail. It's asked for when the signal is back.
      if (!clock.online()) return;
      one.tries += 1;
      const pictures = [...one.waiting];
      one.waiting.clear();
      ask(pictures, address);
    }, ms);
  };
  return {
    failed(picture: P, address: string) {
      const one = addresses.get(address) ?? { tries: 0, at: 0, timer: null, waiting: new Set<P>() };
      addresses.set(address, one);
      one.waiting.add(picture);
      one.at = clock.now();
      const pause = PAUSES[one.tries];
      if (one.timer === null && pause !== undefined) plan(address, one, pause);
    },
    arrived(picture: P, address: string) {
      const one = addresses.get(address);
      one?.waiting.delete(picture);
      if (!one || one.waiting.size > 0) return;
      stop(one);
      addresses.delete(address);
    },
    online() {
      for (const [address, one] of addresses) if (one.waiting.size > 0) plan(address, one, Math.max(0, APART - (clock.now() - one.at)));
    },
    stop() {
      addresses.forEach(stop);
      addresses.clear();
    },
  };
}
