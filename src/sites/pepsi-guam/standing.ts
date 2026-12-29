import type { SyntheticEvent } from "react";

/** The shadow a thing stands in waits for the thing: these go on whatever holds the picture. */
export const standing = {
  ref: (box: HTMLElement | null) => {
    const img = box?.querySelector("img");
    if (img?.complete && img.naturalWidth > 0) box!.dataset.here = "";
  },
  onLoadCapture: (e: SyntheticEvent<HTMLElement>) => {
    e.currentTarget.dataset.here = "";
  },
};
