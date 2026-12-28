import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";

/**
 * A picture further down, fetched when it's about two thirds of a screen away. `loading="lazy"`
 * alone starts thousands of pixels early, which on this page means everything at once.
 */
export function NearImage({ now = false, src, srcSet, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { now?: boolean }) {
  const img = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(now);
  useEffect(() => {
    if (near || !img.current) return;
    const watch = new IntersectionObserver((seen) => seen.some((e) => e.isIntersecting) && setNear(true), { rootMargin: "65% 0px" });
    watch.observe(img.current);
    return () => watch.disconnect();
  }, [near]);
  const show = near || now;
  return <img ref={img} {...rest} src={show ? src : undefined} srcSet={show ? srcSet : undefined} alt="" decoding="async" draggable={false} />;
}
