import type { CardData } from "./card-types";

export type MemberLookup = {
  regNo: string;
  name: string;
  membership: string;
  status: string;
  validUpto: string;
  cnic: string;
  donations: { date: string; amount: number; method?: string; reference?: string; validUpto?: string; daysAdded?: number }[];
  total: number;
  /** The membership card (null while the request is still under process, or rejected). */
  card: CardData | null;
  /** What the charity statement prints: office details, signature, stamp and the member photo (only when a card exists). */
  org: { name: string; tagline: string; address: string; phone: string; email: string };
  signature: string | null;
  stamp: string;
  photo: string | null;
};

export type CaseView = {
  crn: string;
  name: string;
  appliedOn: string;
  verificationNote: string;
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
  /** office contact shown under a case */
  contact?: { phone: string; email: string };
  notFound?: boolean;
};
export const idle: FormState = { status: "idle" };
