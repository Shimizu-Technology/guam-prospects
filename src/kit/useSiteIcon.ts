import { useEffect } from "react";

/**
 * The shared page carries a general tab icon. A site puts up its own while it's open: `useSiteIcon('<svg xmlns="…" viewBox="0 0 32 32">…</svg>')`.
 * Draw something simple from the concept. Never the business's logo: it isn't ours to put there, and it doesn't read at 16 px.
 */
export function useSiteIcon(svg: string) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) return;
    const was = link.href;
    link.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
    return () => {
      link.href = was;
    };
  }, [svg]);
}
