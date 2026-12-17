import { dmyKarachi } from "./case-ledger";

/** Case events that are safe and useful to show as steps of the public timeline. */
export const KINDS_TIMELINE: Record<string, string> = { reported: "Field verification report submitted", verified_ok: "Case approved after verification" };

/** The steps of a finished case in order, one line each, with a date. No names and no private notes. */
export function buildTimeline(x: { applied: string; assigned: string | null; events: { at: string; kind: string }[]; firstCost?: string; lastCost?: string; completed: string | null }) {
  const steps: { at: string; step: string }[] = [];
  const add = (at: string | null | undefined, step: string) => { if (at) steps.push({ at, step }); };
  add(x.applied, "Application received");
  add(x.assigned, "Case given to a member for field verification");
  const first = (k: string) => x.events.find((e) => e.kind === k)?.at;
  add(first("reported"), KINDS_TIMELINE.reported);
  add(first("verified_ok"), KINDS_TIMELINE.verified_ok);
  add(x.firstCost, "First payment made for the case");
  if (x.lastCost && x.lastCost !== x.firstCost) add(x.lastCost, "Last payment made for the case");
  add(x.completed, "Project completed and case closed");
  steps.sort((a, b) => a.at.localeCompare(b.at));
  return steps.map((s) => ({ date: dmyKarachi(s.at), step: s.step }));
}
