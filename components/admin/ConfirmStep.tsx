"use client";

import { PBtn } from "@/components/Busy";
import { btnCls } from "./ui";

/** "Mark completed": sends step=complete after an "Are you sure?". */
export function ConfirmStep() {
  return (
    <PBtn name="step" value="complete" className={btnCls} onClick={(e) => { if (!window.confirm("Mark this case completed? It will be closed.")) e.preventDefault(); }}>
      Mark completed
    </PBtn>
  );
}
