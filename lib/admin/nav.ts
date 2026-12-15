export type NavLink = { href: string; label: string; match?: string[]; children?: NavLink[]; badge?: number };

const hit = (pathname: string, h: string) => pathname === h || pathname.startsWith(`${h}/`);

/** The sub-link that matches the page. When two match (/admin/help and /admin/help/assigned) the longer one wins. */
export function activeChild(pathname: string, group: NavLink): NavLink | undefined {
  let best: NavLink | undefined;
  for (const c of group.children ?? []) {
    if ((c.match ?? [c.href]).some((h) => hit(pathname, h)) && (!best || c.href.length > best.href.length)) best = c;
  }
  return best;
}

export function isActive(pathname: string, link: NavLink): boolean {
  if (link.children) return !!activeChild(pathname, link);
  if (link.href === "/admin") return pathname === "/admin";
  return (link.match ?? [link.href]).some((h) => hit(pathname, h));
}

/** The name shown in the phone top bar: the sub-link if there is one, else the menu. */
export function activeLabel(pathname: string, links: NavLink[]): string | undefined {
  const l = links.find((x) => isActive(pathname, x));
  return l ? (l.children ? activeChild(pathname, l)?.label : l.label) : undefined;
}
