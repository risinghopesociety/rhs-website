import { cn } from "@/lib/utils";

/** Rising Hope Society mark: a figure with raised arms in front of a rising sun, held in a cradle of open hands. */
/** The emblem's drawing only (no <svg> wrapper), so it can also be placed inside other SVGs such as the membership card. */
export function LogoPaths() {
  return (
    <>
      {/* rays */}
      <g stroke="#e9a21b" strokeWidth="2.6" strokeLinecap="round">
        <path d="M32 7v5" />
        <path d="M15.5 13.5l3.4 3.6" />
        <path d="M48.5 13.5l-3.4 3.6" />
        <path d="M7.5 29h5" />
        <path d="M56.5 29h-5" />
      </g>
      {/* sun */}
      <circle cx="32" cy="29" r="12.5" fill="#e9a21b" />
      {/* figure with raised arms */}
      <circle cx="32" cy="26" r="3.9" fill="#0e2347" />
      <path
        d="M32 47V35.5M32 37.5L21 25.5M32 37.5L43 25.5"
        stroke="#0e2347"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* cradle of hands */}
      <path d="M9 43.5C14.5 56 49.5 56 55 43.5" stroke="#3d7a2a" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M17 55.5C25 60 39 60 47 55.5" stroke="#0e2347" strokeWidth="2.6" strokeLinecap="round" opacity="0.9" />
    </>
  );
}

export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <LogoPaths />
    </svg>
  );
}
