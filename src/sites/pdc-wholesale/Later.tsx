import { useEffect, useRef, useState, type ComponentProps } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";

const EMPTY = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * A photo from further down the page. The browser would fetch it along with the opening's doors, so it waits until it's
 * about a screen and a half away. An empty picture keeps its place until then.
 */
export function Later(props: ComponentProps<typeof SitePhoto>) {
  const { slug, name, alt, className, style } = props;
  const place = useRef<HTMLImageElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (!place.current) return;
    const watch = new IntersectionObserver((seen) => seen.some((entry) => entry.isIntersecting) && setNear(true), { rootMargin: "1100px 0px" });
    watch.observe(place.current);
    return () => watch.disconnect();
  }, []);
  const image = getPrivateImage(slug, name);
  if (near || !image) return <SitePhoto {...props} />;
  return <img ref={place} src={EMPTY} alt={alt} width={image.width} height={image.height} className={className} style={style} />;
}
