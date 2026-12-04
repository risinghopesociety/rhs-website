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
