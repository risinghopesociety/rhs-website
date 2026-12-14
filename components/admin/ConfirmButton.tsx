"use client";

import { PBtn } from "@/components/Busy";

/** A submit button that asks "Are you sure?" first. Used for every delete. */
export function ConfirmButton({ message, className, children, ...rest }: { message: string } & React.ComponentProps<"button">) {
  return (
    <PBtn {...rest} className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </PBtn>
  );
}
