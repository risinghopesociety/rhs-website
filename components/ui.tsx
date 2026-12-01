import Link from "next/link";
import { cn } from "@/lib/utils";

const styles = {
  primary: "bg-green text-white hover:bg-green-deep",
  secondary: "bg-ink text-white hover:bg-ink/90",
  ghost: "border border-ink/20 bg-transparent text-ink hover:border-ink hover:bg-white",
  gold: "bg-gold text-ink hover:bg-[#f2b13b]",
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
        "inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-base font-semibold transition-colors",
        styles[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}
