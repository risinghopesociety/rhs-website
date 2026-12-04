import Link from "next/link";
import { cn } from "@/lib/utils";
import { LinkSpinner } from "./Busy";

const styles = {
  primary: "gloss bg-green text-white hover:bg-green-deep",
  secondary: "gloss bg-ink text-white hover:bg-ink/90",
  ghost: "border border-ink/20 bg-transparent text-ink hover:border-ink hover:bg-wash active:scale-[0.97]",
  gold: "gloss bg-gold text-ink hover:bg-[#ffc233]",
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
        "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-base font-semibold transition-colors",
        styles[variant],
        className,
      )}
    >
      {children}
      <LinkSpinner />
    </Link>
  );
}
