/* A help case moves: New → Assigned → verification → Under Process → Completed.
   A rejected case is closed at verification. Stored as `status` + `decision` in grant_requests. */
export type CaseStage = "New" | "Assigned" | "Under Process" | "Completed" | "Rejected" | "Closed";

export function stageOf(status: string, decision: string): CaseStage {
  if (decision === "Rejected") return "Rejected";
  if (status === "Closed") return decision === "Approved" ? "Completed" : "Closed";
  if (decision === "Approved") return "Under Process";
  return status === "Assigned" ? "Assigned" : "New";
}

export type CaseStep = "assign" | "verify" | "progress" | "complete" | "reopen";

export function stepAllowed(step: CaseStep, stage: CaseStage): boolean {
  switch (step) {
    case "assign": return stage === "New" || stage === "Assigned";
    case "verify": return stage === "Assigned";
    case "progress":
    case "complete": return stage === "Under Process";
    case "reopen": return stage === "Completed" || stage === "Rejected" || stage === "Closed";
  }
}
