export type CardData = {
  orgName: string;
  orgTagline: string;
  orgPhone: string;
  orgEmail: string;
  regNo: string;
  fullName: string;
  designation: string;
  membershipType: string;
  status: string; // Active | Expired | Banned | Underprocess
  validUpto: string; // dd-mm-yyyy or ""
  gender: string;
  mobile: string;
  address: string;
  profession: string;
  email: string;
  remarks: string;
  issuedOn: string; // "2 December 2026"
  photo: string | null; // data URL
  signature: string | null; // data URL
  stamp: string | null; // data URL (transparent PNG)
  verifyUrl: string;
};

export type LedgerInput = {
  cnic: string;
  donations: { date: string; amount: number; method?: string; reference?: string; validUpto?: string; daysAdded?: number }[];
  /** Filled for the public page. The admin page leaves them out and they are taken from the card. */
  org?: { name: string; tagline: string; address: string; phone: string; email: string };
  signature?: string | null;
  stamp?: string | null;
  photo?: string | null;
};
