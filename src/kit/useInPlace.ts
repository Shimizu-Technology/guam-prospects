import { useLayoutEffect, useRef } from "react";

/**
 * For an `<img>` inside a `<picture>`: give it this ref and no `src`. WebKit fetches `src` as soon
 * as it's set, before React has put the image in its <picture>, so it downloads the fallback and
 * then the right file. Set once it's in place, it downloads one.
 */
export function useInPlace(src: string | undefined) {
  const img = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    if (src && img.current) img.current.src = src;
  }, [src]);
  return img;
}
