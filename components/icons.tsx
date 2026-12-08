import type { SVGProps } from "react";

/**
 * Airbnb-style icon set.
 * Drawn on a 32x32 grid with a bold 2.5px rounded stroke, generous corner radii and
 * simple geometric shapes, the way Airbnb's UI icons are built. Every icon is a plain
 * SVG that inherits `currentColor`, so size it with `size-*` and colour it with `text-*`.
 * The names match the lucide-react ones they replace, so call sites only change their import.
 */
export type IconProps = SVGProps<SVGSVGElement>;
export type IconType = (props: IconProps) => React.JSX.Element;

function make(children: React.ReactNode, opts: { filled?: boolean } = {}): IconType {
  return function Icon(props: IconProps) {
    return (
      <svg
        viewBox="0 0 32 32"
        width="1em"
        height="1em"
        fill={opts.filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {children}
      </svg>
    );
  };
}

/* Arrows and chevrons */
export const ArrowRight = make(<path d="M5 16h22M18 7l9 9-9 9" />);
export const Eye = make(<><path d="M2 16s5-9 14-9 14 9 14 9-5 9-14 9S2 16 2 16z" /><circle cx="16" cy="16" r="4" /></>);
export const EyeOff = make(<><path d="M4 4l24 24M13.2 7.3A13 13 0 0 1 16 7c9 0 14 9 14 9a22 22 0 0 1-4.4 5.4M8.2 9.3C4.4 11.9 2 16 2 16s5 9 14 9c2 0 3.8-.5 5.4-1.2M13 13a4 4 0 0 0 5.6 5.6" /></>);
export const ArrowLeft = make(<path d="M27 16H5M14 7l-9 9 9 9" />);
export const ChevronDown = make(<path d="M6 12l10 10 10-10" />);
export const ChevronLeft = make(<path d="M20 5L9 16l11 11" />);
export const ChevronRight = make(<path d="M12 5l11 11-11 11" />);

/* Actions */
export const Menu = make(<path d="M5 9h22M5 16h22M5 23h22" />);
export const X = make(<path d="M7 7l18 18M25 7L7 25" />);
export const Check = make(<path d="M5 17l7.5 7.5L27 8" />);
export const Download = make(<path d="M16 4v17M8 14l8 8 8-8M5 28h22" />);
export const Maximize2 = make(<path d="M19 5h8v8M13 27H5v-8M27 5l-9 9M5 27l9-9" />);
export const Copy = make(
  <>
    <rect x="11" y="11" width="16" height="16" rx="4" />
    <path d="M21 11V9a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h2" />
  </>,
);
export const Printer = make(
  <>
    <path d="M9 11V5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v6" />
    <rect x="4" y="11" width="24" height="12" rx="4" />
    <path d="M9 19h14v8a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1z" />
  </>,
);
export const FileText = make(
  <>
    <path d="M10 4h9l9 9v12a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" transform="translate(-1 0)" />
    <path d="M18 4v7a2 2 0 0 0 2 2h7" transform="translate(-1 0)" />
    <path d="M11 20h10M11 25h6" />
  </>,
);

/* Media controls (filled, like Airbnb's carousel controls) */
export const Play = make(<path d="M10 6.5v19a1 1 0 0 0 1.5.85l15-9.5a1 1 0 0 0 0-1.7l-15-9.5A1 1 0 0 0 10 6.5z" strokeWidth={2} />, { filled: true });
export const Pause = make(
  <>
    <rect x="8" y="6" width="5.5" height="20" rx="2.75" strokeWidth={0} />
    <rect x="18.5" y="6" width="5.5" height="20" rx="2.75" strokeWidth={0} />
  </>,
  { filled: true },
);

/* Contact */
export const Mail = make(
  <>
    <rect x="3" y="6" width="26" height="20" rx="5" />
    <path d="M5 10l11 8 11-8" />
  </>,
);
export const Phone = make(
  <path d="M9.5 4h3.2l2.6 6.6-3.3 2.2a15 15 0 0 0 6.2 6.2l2.2-3.3 6.6 2.6v3.2A3.5 3.5 0 0 1 24 25C14 25 7 18 7 8a3.5 3.5 0 0 1 2.5-4z" />,
);
export const MapPin = make(
  <>
    <path d="M16 29S6.5 20.5 6.5 13a9.5 9.5 0 0 1 19 0C25.5 20.5 16 29 16 29z" />
    <circle cx="16" cy="13" r="3.5" />
  </>,
);
export const MessageCircle = make(
  <path d="M16 4C9 4 3.5 9 3.5 15.5c0 3.1 1.3 5.9 3.4 8L5.5 28.5l5.3-2.4c1.6.5 3.3.8 5.2.8 7 0 12.5-5 12.5-11.4S23 4 16 4z" />,
);
export const Smartphone = make(
  <>
    <rect x="8" y="3" width="16" height="26" rx="5" />
    <path d="M13.5 24h5" />
  </>,
);

/* Service icons used on the home page */
export const Camera = make(
  <>
    <path d="M4 12a4 4 0 0 1 4-4h2.2a2 2 0 0 0 1.7-1l.8-1.3A2 2 0 0 1 14.4 5h3.2a2 2 0 0 1 1.7 1l.8 1.3a2 2 0 0 0 1.7 1H24a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" />
    <circle cx="16" cy="17" r="5" />
  </>,
);
export const CreditCard = make(
  <>
    <rect x="3" y="6" width="26" height="20" rx="5" />
    <path d="M3 13h26M8 20h6" />
  </>,
);
export const ShieldCheck = make(
  <>
    <path d="M16 3.5l10 3.8v8.2c0 6.2-4.1 10.8-10 13-5.9-2.2-10-6.8-10-13V7.3z" />
    <path d="M11.5 16l3.5 3.5 6-7" />
  </>,
);
export const LifeBuoy = make(
  <>
    <circle cx="16" cy="16" r="12" />
    <circle cx="16" cy="16" r="5" />
    <path d="M7.5 7.5l5 5M24.5 7.5l-5 5M7.5 24.5l5-5M24.5 24.5l-5-5" />
  </>,
);
export const Heart = make(
  <path d="M16 27C6 20.5 3.5 15 3.5 11a6.5 6.5 0 0 1 12.5-2.5A6.5 6.5 0 0 1 28.5 11C28.5 15 26 20.5 16 27z" />,
);
/** A heart held in an open hand: used for donations. */
export const HeartHandshake = make(
  <>
    <path d="M16 15.5c-4.6-3-6.5-5.4-6.5-7.6a3.6 3.6 0 0 1 6.5-2.1 3.6 3.6 0 0 1 6.5 2.1c0 2.2-1.9 4.6-6.5 7.6z" />
    <path d="M3 21.5h4.5l5.2 2.2h6.3a2 2 0 0 0 0-4h-5" />
    <path d="M19 23.7l7.2-3.4a2.2 2.2 0 0 1 2.4 3.6l-7 4.6a6 6 0 0 1-3.3 1H7.5" />
  </>,
);

/* ------------------------------------------------------------------
   3D service icons (home page).
   Airbnb's product icons (Homes, Experiences, Services) are small 3D-style illustrations with
   gradients, a soft highlight and a ground shadow. These are original icons for our own services,
   drawn in the same style: soft light-to-dark gradients, a glossy highlight and a blurred shadow.
   Drawn on a 64x64 grid. Colours are fixed on purpose (neutral greys, gold, and the Rausch red).
------------------------------------------------------------------- */
function solid(children: React.ReactNode): IconType {
  return function Solid(props: IconProps) {
    return (
      <svg viewBox="0 0 64 64" width="1em" height="1em" fill="none" aria-hidden="true" focusable="false" {...props}>
        {children}
      </svg>
    );
  };
}

const Shadow = ({ id, cx = 32, cy = 58, rx = 20, ry = 3.6 }: { id: string; cx?: number; cy?: number; rx?: number; ry?: number }) => (
  <>
    <defs><filter id={id} x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="2.2" /></filter></defs>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#000" opacity="0.2" filter={`url(#${id})`} />
  </>
);
const stops = (...c: string[]) => c.map((v, i) => <stop key={i} offset={c.length === 1 ? 0 : i / (c.length - 1)} stopColor={v} />);

/** Online membership: two membership cards, one Rausch, one white with a gold chip. */
export const ServiceCard = solid(
  <>
    <defs>
      <linearGradient id="svc-card-w" x1="0" y1="0" x2="0" y2="1">{stops("#ffffff", "#e3e3ea")}</linearGradient>
      <linearGradient id="svc-card-r" x1="0" y1="0" x2="1" y2="1">{stops("#ff8aa0", "#ff385c", "#d6093a")}</linearGradient>
      <linearGradient id="svc-card-g" x1="0" y1="0" x2="1" y2="1">{stops("#ffe9a0", "#f0b52e", "#c98a12")}</linearGradient>
      <linearGradient id="svc-card-s" x1="0" y1="0" x2="0" y2="1">{stops("#4a4a52", "#1d1d21")}</linearGradient>
    </defs>
    <Shadow id="svc-card-b" cy={58} rx={22} />
    <g transform="rotate(11 32 24)">
      <rect x="15" y="9.5" width="38" height="26" rx="5" fill="#a30730" />
      <rect x="15" y="7" width="38" height="26" rx="5" fill="url(#svc-card-r)" />
      <rect x="15" y="7" width="38" height="13" rx="5" fill="#fff" opacity="0.18" />
    </g>
    <g transform="rotate(-8 30 38)">
      <rect x="8" y="23.5" width="43" height="28" rx="5.5" fill="#bdbdc8" />
      <rect x="8" y="21" width="43" height="28" rx="5.5" fill="url(#svc-card-w)" />
      <rect x="8" y="27" width="43" height="6.5" fill="url(#svc-card-s)" />
      <rect x="13" y="37.5" width="10" height="7.5" rx="2" fill="url(#svc-card-g)" />
      <path d="M13 41.250h10M18 37.500v7.5" stroke="#b8800f" strokeWidth="0.8" opacity="0.6" />
      <rect x="28" y="38.5" width="17" height="2.8" rx="1.4" fill="#c7c7d0" />
      <rect x="28" y="43.5" width="11" height="2.8" rx="1.4" fill="#d9d9e0" />
      <path d="M13.5 21h32a5.5 5.5 0 0 1 5.5 5.500V27H8v-.5A5.5 5.5 0 0 1 13.5 21z" fill="#fff" opacity="0.65" />
    </g>
  </>,
);

/** Verify and donation record: a glossy Rausch shield with a check. */
export const ServiceShield = solid(
  <>
    <defs>
      <linearGradient id="svc-sh-rim" x1="0" y1="0" x2="1" y2="1">{stops("#ffa0b2", "#ff385c", "#b3082f")}</linearGradient>
      <linearGradient id="svc-sh-face" x1="0" y1="0" x2="0" y2="1">{stops("#ff6a87", "#ff2d55", "#e0113f")}</linearGradient>
    </defs>
    <Shadow id="svc-sh-b" cy={59} rx={17} />
    <path d="M32 5l21 7.500V30c0 13-9 23-21 28C20 53 11 43 11 30V12.500z" fill="url(#svc-sh-rim)" />
    <path d="M32 10.500l16 5.500v14c0 10.5-7 18.5-16 22.800C23 48.5 16 40.5 16 30V16z" fill="url(#svc-sh-face)" />
    <path d="M32 10.500L16 16v14c0 10.5 7 18.5 16 22.800z" fill="#fff" opacity="0.14" />
    <path d="M18 18.500l14-5 6 2.100c-9 1-17 6-20 13z" fill="#fff" opacity="0.32" />
    <path d="M23.5 33l6 6L41 26.5" stroke="#000" strokeOpacity="0.22" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 1.8)" />
    <path d="M23.5 33l6 6L41 26.5" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </>,
);

/** Help desk: a 3D life ring, red and white. */
export const ServiceLifebuoy = solid(
  <>
    <defs>
      <linearGradient id="svc-lb-w" x1="0" y1="0" x2="0" y2="1">{stops("#ffffff", "#e6e6ec")}</linearGradient>
      <linearGradient id="svc-lb-r" x1="0" y1="0" x2="0" y2="1">{stops("#ff7f98", "#ff385c", "#e0113f")}</linearGradient>
    </defs>
    <Shadow id="svc-lb-b" cy={58} rx={22} />
    {/* thickness (lower copy) */}
    <circle cx="32" cy="36" r="17" stroke="#c4c4ce" strokeWidth="12" />
    <circle cx="32" cy="36" r="17" stroke="#a30730" strokeWidth="12" strokeDasharray="13.350 13.350" transform="rotate(-22.5 32 36)" />
    {/* top face */}
    <circle cx="32" cy="31" r="17" stroke="url(#svc-lb-w)" strokeWidth="12" />
    <circle cx="32" cy="31" r="17" stroke="url(#svc-lb-r)" strokeWidth="12" strokeDasharray="13.350 13.350" transform="rotate(-22.5 32 31)" />
    <circle cx="32" cy="31" r="11" stroke="#000" strokeOpacity="0.1" strokeWidth="1.5" />
    <path d="M17.5 24.500A16 16 0 0 1 28 15.3" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
  </>,
);

/** Donate online: a glossy heart resting on a stack of gold coins. */
export const ServiceHeart = solid(
  <>
    <defs>
      <linearGradient id="svc-ht-h" x1="0" y1="0" x2="0.8" y2="1">{stops("#ff8aa0", "#ff385c", "#cf0a38")}</linearGradient>
      <linearGradient id="svc-ht-top" x1="0" y1="0" x2="1" y2="1">{stops("#fff1b8", "#f3bf3a")}</linearGradient>
      <linearGradient id="svc-ht-side" x1="0" y1="0" x2="1" y2="0">{stops("#c98a12", "#f0b52e", "#b87a0c")}</linearGradient>
    </defs>
    <Shadow id="svc-ht-b" cy={58.5} rx={19} />
    {[48, 43, 38].map((c) => (
      <g key={c}>
        <rect x="16.5" y={c} width="31" height="5" fill="url(#svc-ht-side)" />
        <ellipse cx="32" cy={c + 5} rx="15.5" ry="5" fill="#b87a0c" />
        <ellipse cx="32" cy={c} rx="15.5" ry="5" fill="url(#svc-ht-top)" />
        <ellipse cx="32" cy={c} rx="10.5" ry="3.2" stroke="#c98a12" strokeOpacity="0.55" strokeWidth="1" />
      </g>
    ))}
    <ellipse cx="32" cy="37.5" rx="8" ry="2.2" fill="#000" opacity="0.2" />
    <path d="M32 38C17.5 28.5 13 21.5 13 15.500a9 9 0 0 1 19-3.5 9 9 0 0 1 19 3.500c0 6-4.5 13-19 22.500z" fill="url(#svc-ht-h)" />
    <path d="M17 14.500a6.5 6.5 0 0 1 8-5" stroke="#fff" strokeOpacity="0.75" strokeWidth="2.8" strokeLinecap="round" />
    <ellipse cx="42" cy="22" rx="3" ry="5" fill="#fff" opacity="0.12" transform="rotate(30 42 22)" />
  </>,
);

/** Our work: a 3D camera with a glass lens. */
export const ServiceCamera = solid(
  <>
    <defs>
      <linearGradient id="svc-cm-body" x1="0" y1="0" x2="0" y2="1">{stops("#5b5b66", "#25252b")}</linearGradient>
      <linearGradient id="svc-cm-top" x1="0" y1="0" x2="0" y2="1">{stops("#fbfbfd", "#b7b7c2")}</linearGradient>
      <linearGradient id="svc-cm-ring" x1="0" y1="0" x2="1" y2="1">{stops("#f4f4f8", "#8a8a96")}</linearGradient>
      <radialGradient id="svc-cm-glass" cx="0.35" cy="0.3" r="0.9">{stops("#7a7a8c", "#1c1c24", "#0b0b10")}</radialGradient>
      <linearGradient id="svc-cm-btn" x1="0" y1="0" x2="0" y2="1">{stops("#ff7f98", "#e0113f")}</linearGradient>
    </defs>
    <Shadow id="svc-cm-b" cy={58} rx={23} />
    <rect x="23" y="9.5" width="18" height="9" rx="3" fill="url(#svc-cm-top)" />
    <rect x="45" y="10" width="9" height="5.5" rx="2.7" fill="url(#svc-cm-btn)" />
    <rect x="6" y="15" width="52" height="16" rx="6.5" fill="url(#svc-cm-top)" />
    <rect x="6" y="23" width="52" height="30" rx="7.5" fill="url(#svc-cm-body)" />
    <rect x="11" y="19" width="8" height="5" rx="1.8" fill="#fff" />
    <circle cx="32" cy="38.5" r="14.5" fill="url(#svc-cm-ring)" />
    <circle cx="32" cy="38.5" r="11.5" fill="#2a2a32" />
    <circle cx="32" cy="38.5" r="9" fill="url(#svc-cm-glass)" />
    <circle cx="32" cy="38.5" r="4.2" stroke="#ff385c" strokeOpacity="0.55" strokeWidth="1.2" />
    <circle cx="28" cy="34.5" r="2.4" fill="#fff" opacity="0.9" />
    <path d="M36 44.500a7 7 0 0 0 3.5-4" stroke="#fff" strokeOpacity="0.35" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="49" cy="29" r="1.8" fill="#ff385c" />
  </>,
);

/** Track your case: a document with a magnifying glass. */
export const ServiceTrack = solid(
  <>
    <defs>
      <linearGradient id="svc-tr-p" x1="0" y1="0" x2="0" y2="1">{stops("#ffffff", "#e3e3ea")}</linearGradient>
      <linearGradient id="svc-tr-ring" x1="0" y1="0" x2="1" y2="1">{stops("#4a4a52", "#1d1d21")}</linearGradient>
      <radialGradient id="svc-tr-glass" cx="0.35" cy="0.3" r="0.9">{stops("#ffffff", "#ffd1da", "#ff8aa0")}</radialGradient>
    </defs>
    <Shadow id="svc-tr-b" cy={58.5} rx={20} />
    <rect x="9" y="9" width="32" height="42" rx="5" fill="#bdbdc8" />
    <rect x="9" y="6" width="32" height="42" rx="5" fill="url(#svc-tr-p)" />
    <rect x="15" y="14" width="14" height="3.2" rx="1.6" fill="#ff385c" />
    <rect x="15" y="21" width="20" height="2.8" rx="1.4" fill="#c7c7d0" />
    <rect x="15" y="27" width="16" height="2.8" rx="1.4" fill="#d9d9e0" />
    <rect x="15" y="33" width="9" height="2.8" rx="1.4" fill="#d9d9e0" />
    <rect x="42" y="42" width="6" height="17" rx="3" fill="url(#svc-tr-ring)" transform="rotate(-45 42 42)" />
    <circle cx="38" cy="38" r="11.5" fill="url(#svc-tr-ring)" />
    <circle cx="38" cy="38" r="8.5" fill="url(#svc-tr-glass)" />
    <path d="M32.5 36a6 6 0 0 1 4.5-4.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </>,
);

/* Used by the Our Work, News, Stories, Team and Contact pages */
export const SearchIcon = make(<><circle cx="14" cy="14" r="9" /><path d="M21 21l6 6" /></>);
export const CalendarIcon = make(<><rect x="4" y="6" width="24" height="22" rx="5" /><path d="M4 13h24M11 3v6M21 3v6" /></>);
export const PhotosIcon = make(<><rect x="4" y="5" width="24" height="22" rx="5" /><circle cx="11.5" cy="12.5" r="2" /><path d="M6 25l8-8 5 5 3-3 6 6" /></>);
export const PlayIcon = make(<path d="M10 6l17 10-17 10z" />, { filled: true });
export const PersonIcon = make(<><circle cx="16" cy="11" r="6" /><path d="M5 28c1-6 5.5-9 11-9s10 3 11 9" /></>);
export const ShareIcon = make(<><circle cx="24" cy="7" r="3.5" /><circle cx="8" cy="16" r="3.5" /><circle cx="24" cy="25" r="3.5" /><path d="M11 14.5l10-6M11 17.5l10 6" /></>);
export const FacebookIcon = make(<path d="M19 28V17h4l.8-5H19V9c0-1.7 1-3 3-3h2V2h-4c-4 0-6 2.5-6 6v4h-4v5h4v11z" />, { filled: true });
export const InstagramIcon = make(<><rect x="4" y="4" width="24" height="24" rx="7" /><circle cx="16" cy="16" r="6" /><path d="M23 9h.01" /></>);
export const YoutubeIcon = make(<><rect x="3" y="7" width="26" height="18" rx="6" /><path d="M13.5 12.5l6 3.5-6 3.5z" fill="currentColor" /></>);
