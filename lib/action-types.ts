import type { CardData } from "./card-types";

export type MemberLookup = {
  regNo: string;
  name: string;
  membership: string;
  status: string;
  validUpto: string;
  cnic: string;
  donations: { date: string; amount: number; method?: string; reference?: string }[];
  total: number;
  /** The membership card (null when the member is not approved yet, or banned). */
  card: CardData | null;
};

export type CaseView = {
  crn: string;
  helpType: string;
  amountRequired: number;
  amountApproved: number | null;
  status: string;
  decision: string;
  decisionNote: string;
  assignedTo: string;
  assignedContact: string;
};

export type FormState = {
  status: "idle" | "ok" | "error";
  message?: string;
  errors?: Record<string, string>;
  /** extra result data for the UI (kept small and free of private details) */
  data?: Record<string, string>;
  member?: MemberLookup;
  cases?: CaseView[];
};
export const idle: FormState = { status: "idle" };
