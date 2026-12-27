import type { ReactNode } from "react";
import { Link, NavLink, useSearchParams } from "react-router";

/** A link inside the site that carries the chosen language along. */
export function SiteLink({ to, className, nav, replace, onClick, children }: { to: string; className?: string; nav?: boolean; /** Takes the place of the entry the open menu made. */ replace?: boolean; onClick?: () => void; children: ReactNode }) {
  const [params] = useSearchParams();
  const lang = params.get("lang");
  const target = { pathname: to ? `/spe/${to}` : "/spe", search: lang ? `?lang=${lang}` : "" };
  return nav ? (
    <NavLink to={target} replace={replace} end className={className} onClick={onClick}>
      {children}
    </NavLink>
  ) : (
    <Link to={target} className={className} onClick={onClick}>
      {children}
    </Link>
  );
}
