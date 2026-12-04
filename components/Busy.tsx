"use client";

import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { useLinkStatus } from "next/link";
import { cn } from "@/lib/utils";

export const Spinner = ({ className }: { className?: string }) => <span aria-hidden className={cn("spinner", className)} />;

/** Submit button for server-action forms: disables itself and shows a spinner on the one that was clicked until the action finishes. */
export function PBtn({ children, className, onClick, ...rest }: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  const [mine, setMine] = useState(false);
  useEffect(() => { if (!pending) setMine(false); }, [pending]);
  return (
    <button
      {...rest}
      onClick={(e) => { onClick?.(e); setMine(true); }}
      disabled={rest.disabled || pending}
      aria-busy={pending && mine}
      className={cn("gap-2 disabled:cursor-progress", className)}
    >
      {pending && mine && <Spinner />}
      {children}
    </button>
  );
}

/** Shown inside a <Link> while the next page is loading. */
export function LinkSpinner() {
  const { pending } = useLinkStatus();
  return pending ? <Spinner /> : null;
}
