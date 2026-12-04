import Link from "next/link";
import { cn } from "@/lib/utils";
import { LinkSpinner } from "./Busy";

/** Airbnb buttons: 8px radius, 48px tall, weight 500. Primary = flat Rausch, secondary = white with 1px ink outline. */
const styles = {
  primary: "btn-press bg-green text-white hover:bg-green-deep",
  secondary: "border border-ink bg-white text-ink hover:bg-wash",
  ghost: "border border-ink bg-transparent text-ink hover:bg-wash",
  gold: "btn-press bg-green text-white hover:bg-green-deep",
} as const;

export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: keyof typeof styles;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-12 items-center justify-center gap-2 rounded-lg px-6 text-base font-medium transition-colors",
        styles[variant],
        className,
      )}
    >
      {children}
      <LinkSpinner />
    </Link>
  );
}
