"use client";

import { PBtn } from "@/components/Busy";

/** A submit button that asks "Are you sure?" first. Used for every delete. */
export function ConfirmButton({ message, className, children }: { message: string; className?: string; children: React.ReactNode }) {
  return (
    <PBtn className={className} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }}>
      {children}
    </PBtn>
  );
}
