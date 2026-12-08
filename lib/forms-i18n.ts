import type { Bi, Locale } from "./i18n";
import { t } from "./i18n";

const b = (en: string, ur: string): Bi => ({ en, ur });

export const OPTIONS = {
  gender: [
    { value: "Male", label: b("Male", "مرد") },
    { value: "Female", label: b("Female", "عورت") },
    { value: "Other", label: b("Other", "دیگر") },
  ],
  helpGender: [
    { value: "Male", label: b("Male", "مرد") },
    { value: "Female", label: b("Female", "عورت") },
  ],
  province: [
    { value: "Punjab", label: b("Punjab", "پنجاب") },
    { value: "Sindh", label: b("Sindh", "سندھ") },
    { value: "KPK", label: b("KPK", "خیبر پختونخوا") },
    { value: "Balochistan", label: b("Balochistan", "بلوچستان") },
    { value: "AJK", label: b("AJK", "آزاد کشمیر") },
    { value: "GB", label: b("GB", "گلگت بلتستان") },
  ],
  membership: [
    { value: "General Member", label: b("General Member", "جنرل ممبر") },
    { value: "Life Member", label: b("Life Member", "لائف ممبر") },
    { value: "Honorary Member", label: b("Honorary Member", "اعزازی ممبر") },
    { value: "Patron Member", label: b("Patron Member", "سرپرست ممبر") },
  ],
  help: [
    { value: "Food Packages", label: b("Food Packages", "راشن پیکج") },
    { value: "Medical Help", label: b("Medical Help", "طبی امداد") },
    { value: "Shelter / House", label: b("Shelter / House", "پناہ / مکان") },
    { value: "Education Support", label: b("Education Support", "تعلیمی معاونت") },
    { value: "Wheel Chair", label: b("Wheel Chair", "وہیل چیئر") },
    { value: "Water Project Grant", label: b("Water Project Grant", "پانی کے منصوبے کی گرانٹ") },
    { value: "Business Support", label: b("Business Support", "کاروباری معاونت") },
    { value: "Other", label: b("Other", "دیگر") },
  ],
} as const;

export const STATUS_LABEL: Record<string, Bi> = {
  Underprocess: b("Under process", "زیرِ کارروائی"),
  Active: b("Active", "فعال"),
  Expired: b("Expired", "میعاد ختم"),
  Banned: b("Banned", "پابندی"),
  New: b("New", "نیا"),
  Assigned: b("Assigned", "تفویض شدہ"),
  Closed: b("Closed", "بند"),
  "Under Process": b("Under process", "کام جاری ہے"),
  Completed: b("Completed", "مکمل"),
  Approved: b("Approved", "منظور"),
  Rejected: b("Rejected", "مسترد"),
};
export const statusLabel = (s: string, l: Locale) => (STATUS_LABEL[s] ? t(STATUS_LABEL[s], l) : s);

export const F = {
  cnic: b("CNIC", "شناختی کارڈ نمبر"),
  dob: b("Date of birth", "تاریخ پیدائش"),
  fullName: b("Full name", "پورا نام"),
  asOnCnic: b("As on CNIC", "جیسا شناختی کارڈ پر ہے"),
  father: b("Father / husband name", "والد / شوہر کا نام"),
  gender: b("Gender", "جنس"),
  selectGender: b("Select gender", "جنس منتخب کریں"),
  profession: b("Profession", "پیشہ"),
  professionEg: b("e.g. Teacher, Farmer", "مثلاً استاد، کسان"),
  mobile: b("Mobile number", "موبائل نمبر"),
  email: b("Email", "ای میل"),
  optional: b("optional", "اختیاری"),
  province: b("Province", "صوبہ"),
  membershipType: b("Membership type", "رکنیت کی قسم"),
  selectType: b("Select type", "قسم منتخب کریں"),
  address: b("Full address", "مکمل پتہ"),
  photo: b("Passport-size photo", "پاسپورٹ سائز تصویر"),
  photoHint: b("A clear face photo. It is made smaller automatically.", "چہرے کی صاف تصویر۔ یہ خود بخود چھوٹی کر دی جاتی ہے۔"),
  helpType: b("What help do you need", "آپ کو کس قسم کی مدد چاہیے"),
  amount: b("Amount required (Rs.)", "مطلوبہ رقم (روپے)"),
  submit: b("Submit", "جمع کرائیں"),
  submitting: b("Submitting…", "جمع ہو رہا ہے…"),
  check: b("Check", "دیکھیں"),
  checking: b("Checking…", "دیکھا جا رہا ہے…"),
  required: b("*", "*"),
  regNo: b("Registration number", "رجسٹریشن نمبر"),
  memberName: b("Name", "نام"),
  status: b("Status", "حیثیت"),
  validUpto: b("Valid up to", "میعاد"),
  membership: b("Membership", "رکنیت"),
  donations: b("Your donations", "آپ کے عطیات"),
  total: b("Total", "کل"),
  noDonations: b("No donations recorded yet.", "ابھی کوئی عطیہ درج نہیں۔"),
  date: b("Date", "تاریخ"),
  rs: b("Rs.", "روپے"),
  crn: b("Case number", "کیس نمبر"),
  caseHelp: b("Help requested", "مطلوبہ مدد"),
  requested: b("Amount required", "مطلوبہ رقم"),
  approved: b("Amount approved", "منظور شدہ رقم"),
  decision: b("Decision", "فیصلہ"),
  note: b("Note from RHS", "آر ایچ ایس کا نوٹ"),
  assigned: b("Assigned to", "ذمہ دار"),
  contact: b("Contact", "رابطہ"),
  another: b("Submit another", "ایک اور جمع کرائیں"),
  clear: b("Clear", "صاف کریں"),
  clearForm: b("Clear form", "فارم صاف کریں"),
  back: b("Back", "واپس"),
  dupMemberTitle: b("Already Registered!", "پہلے سے رجسٹرڈ ہیں!"),
  dupMemberText: b("You are already a Registered Member of Rising Hope Society. Please check your registration status using the Verify your membership option.", "آپ پہلے سے رائزنگ ہوپ سوسائٹی کے رجسٹرڈ ممبر ہیں۔ اپنی رجسٹریشن کی صورتحال \"ممبرشپ کی تصدیق\" سے دیکھیں۔"),
  dupCaseTitle: b("Case Already Submitted!", "کیس پہلے سے جمع ہے!"),
  dupCaseText: b("Your case is already submitted. Please check its status using Track your case.", "آپ کا کیس پہلے سے جمع ہے۔ اس کی صورتحال \"کیس ٹریک کریں\" سے دیکھیں۔"),
  dupVerify: b("Verify my membership", "میری ممبرشپ کی تصدیق"),
  dupTrack: b("Check request status", "درخواست کی صورتحال"),
  dupTry: b("Try different CNIC", "دوسرا شناختی کارڈ آزمائیں"),
  dear: b("Dear", "محترم/محترمہ"),
  /* errors */
  e_required: b("This field is required.", "یہ خانہ لازمی ہے۔"),
  e_cnic: b("Enter 13 digits like 00000-0000000-0.", "13 ہندسے لکھیں، جیسے 00000-0000000-0۔"),
  e_dob: b("Enter a real date as dd-mm-yyyy.", "درست تاریخ dd-mm-yyyy لکھیں۔"),
  e_mobile: b("Enter a mobile number like 0300-0000000.", "موبائل نمبر 0300-0000000 کی طرح لکھیں۔"),
  e_email: b("Enter a valid email address.", "درست ای میل لکھیں۔"),
  e_name: b("Enter at least 2 letters.", "کم از کم 2 حروف لکھیں۔"),
  e_amount: b("Enter an amount above zero.", "صفر سے زیادہ رقم لکھیں۔"),
  e_choice: b("Please choose one.", "براہِ کرم ایک چنیں۔"),
  e_photo: b("Add a photo (JPG, PNG or WebP, under 2 MB).", "تصویر لگائیں (JPG، PNG یا WebP، 2 ایم بی سے کم)۔"),
  e_human: b("Spam check failed. Please try again.", "اسپام چیک ناکام رہا۔ دوبارہ کوشش کریں۔"),
  e_server: b("Something went wrong on our side. Please try again, or message us on WhatsApp.", "ہماری طرف سے کوئی مسئلہ ہو گیا۔ دوبارہ کوشش کریں یا واٹس ایپ پر پیغام کریں۔"),
  e_rate: b("Too many attempts. Please wait an hour and try again, or contact us on WhatsApp.", "بہت زیادہ کوششیں ہو گئیں۔ براہِ کرم ایک گھنٹے بعد دوبارہ کوشش کریں یا واٹس ایپ پر رابطہ کریں۔"),
  e_notfound: b("No record found for these details.", "ان تفصیلات پر کوئی ریکارڈ نہیں ملا۔"),
} as const;

export const f = (k: keyof typeof F, l: Locale) => t(F[k], l);

export type Contact = { phone: string; email: string };
const tail = (c: Contact) => [c.phone, c.email].filter(Boolean).join(" | ");

export const msgRegistered = (l: Locale, name: string, no: string, c: Contact) =>
  l === "ur"
    ? `محترم/محترمہ ${name}، آپ کی رجسٹریشن جمع ہو گئی ہے۔ آپ کا نمبر ${no} ہے اور یہ زیرِ کارروائی ہے۔ رابطہ: ${tail(c)}`
    : `Dear ${name}, your registration was submitted as ${no}. It is under process. Contact: ${tail(c)}`;
export const msgDuplicateMember = (l: Locale, name: string, no: string, c: Contact) =>
  l === "ur"
    ? `محترم/محترمہ ${name}، آپ پہلے سے ${no} کے طور پر رجسٹرڈ ہیں۔ رابطہ: ${tail(c)}`
    : `Dear ${name}, you are already registered as ${no}. Contact: ${tail(c)}`;
export const msgCase = (l: Locale, name: string, crn: string, c: Contact) =>
  l === "ur"
    ? `محترم/محترمہ ${name}، آپ کی درخواست کیس نمبر ${crn} کے طور پر درج ہو گئی ہے۔ رابطہ: ${tail(c)}`
    : `Dear ${name}, your request was registered as case ${crn}. Contact: ${tail(c)}`;
export const msgDuplicateCase = (l: Locale, name: string, crn: string, c: Contact) =>
  l === "ur"
    ? `محترم/محترمہ ${name}، آپ کا کیس پہلے سے ${crn} کے طور پر درج ہے۔ رابطہ: ${tail(c)}`
    : `Dear ${name}, your case is already registered as ${crn}. Contact: ${tail(c)}`;
