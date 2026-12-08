export type NavLink = { href: string; label: string; match?: string[] };

export function isActive(pathname: string, link: NavLink): boolean {
  if (link.href === "/admin") return pathname === "/admin";
  return (link.match ?? [link.href]).some((h) => pathname === h || pathname.startsWith(`${h}/`));
}
