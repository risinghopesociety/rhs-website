export type MemberLookup = {
  regNo: string;
  name: string;
  membership: string;
  status: string;
  validUpto: string;
  donations: { date: string; amount: number }[];
  total: number;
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
