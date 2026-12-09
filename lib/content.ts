import type { Bi } from "./i18n";

/* Default content. Once the admin panel saves a value to Supabase (table `site_content`),
   that value replaces the matching default here. Nothing below is hard-wired into the pages. */

export type Cta = { label: Bi; href: string; variant: "primary" | "secondary" | "ghost" };
export type Slide = { image: string; title: Bi; caption: Bi };
export type Service = { icon: "card" | "shield" | "lifebuoy" | "heart" | "camera"; title: Bi; text: Bi; href: string };

export type SiteSettings = {
  name: Bi;
  tagline: Bi;
  motto: Bi;
  location: Bi;
  footerBlurb: Bi;
  whatsapp: string;
  email: string;
  phone: string;
  facebook: string;
  instagram: string;
  youtube: string;
  androidApkUrl: string;
  signatureUrl: string;
  /** Round office stamp (transparent PNG). Empty = the built-in default stamp. */
  stampUrl: string;
};

export type HomeContent = {
  hero: { title: Bi; text: Bi; ctas: Cta[] };
  slidesHeading: Bi;
  slides: Slide[];
  purpose: { label: Bi; heading: Bi; text: Bi; badges: Bi[]; noteTitle: Bi; noteText: Bi };
  services: { label: Bi; heading: Bi; text: Bi; items: Service[] };
  closing: { heading: Bi; text: Bi };
};

export const defaultSite: SiteSettings = {
  name: { en: "Rising Hope Society", ur: "رائزنگ ہوپ سوسائٹی" },
  tagline: { en: "Khairpur Tamewali · Bahawalpur", ur: "خیرپور ٹامے والی، بہاولپور" },
  motto: { en: "Empower · Educate · Elevate", ur: "بااختیار · تعلیم یافتہ · سربلند" },
  location: { en: "Khairpur Tamewali, Bahawalpur, Pakistan", ur: "خیرپور ٹامے والی، بہاولپور، پاکستان" },
  footerBlurb: {
    en: "Community welfare in Khairpur Tamewali, powered by volunteers and donors.",
    ur: "خیرپور ٹامے والی میں کمیونٹی کی فلاح، رضاکاروں اور عطیہ دہندگان کے سہارے۔",
  },
  whatsapp: "923088919628",
  email: "risinghopesociety@gmail.com",
  phone: "0308-8919628",
  facebook: "",
  instagram: "",
  youtube: "",
  androidApkUrl: "",
  signatureUrl: "",
  stampUrl: "",
};

export const defaultHome: HomeContent = {
  hero: {
    title: { en: "Real help, real change.", ur: "حقیقی مدد، حقیقی تبدیلی۔" },
    text: {
      en: "Grassroots welfare work in Khairpur Tamewali, powered entirely by volunteers and generous donors.",
      ur: "خیرپور ٹامے والی میں نچلی سطح پر فلاحی کام، مکمل طور پر رضاکاروں اور فیاض عطیہ دہندگان کے سہارے۔",
    },
    ctas: [
      { label: { en: "Donate", ur: "عطیہ کریں" }, href: "/donate", variant: "primary" },
      { label: { en: "Get help", ur: "امداد حاصل کریں" }, href: "/help", variant: "secondary" },
      { label: { en: "Join us", ur: "ہمارے ساتھ شامل ہوں" }, href: "/members", variant: "ghost" },
    ],
  },
  slidesHeading: { en: "Current activities", ur: "جاری سرگرمیاں" },
  slides: [
    {
      image: "/images/slide1.jpg",
      title: { en: "Visiting families where they live", ur: "خاندانوں سے ان کے گھروں پر ملاقات" },
      caption: {
        en: "Volunteers assess needs on the ground before any help is given.",
        ur: "کسی بھی مدد سے پہلے رضاکار موقع پر ضرورت کا جائزہ لیتے ہیں۔",
      },
    },
    {
      image: "/images/slide2.jpg",
      title: { en: "Clean drinking water", ur: "صاف میٹھا پانی" },
      caption: {
        en: "Hand pumps installed and checked for families without safe water.",
        ur: "صاف پانی سے محروم خاندانوں کے لیے ہینڈ پمپ لگائے اور جانچے جاتے ہیں۔",
      },
    },
    {
      image: "/images/slide3.jpg",
      title: { en: "Care for the elderly and the sick", ur: "بزرگوں اور بیماروں کی دیکھ بھال" },
      caption: {
        en: "Home visits to people who cannot travel to ask for help.",
        ur: "ان لوگوں کے گھروں کا دورہ جو مدد مانگنے کے لیے سفر نہیں کر سکتے۔",
      },
    },
    {
      image: "/images/slide4.jpg",
      title: { en: "Rebuilding shelter", ur: "چھت کی بحالی" },
      caption: {
        en: "Support for families rebuilding damaged homes.",
        ur: "تباہ شدہ گھروں کی تعمیرِ نو میں خاندانوں کی مدد۔",
      },
    },
  ],
  purpose: {
    label: { en: "Our purpose", ur: "ہمارا مقصد" },
    heading: {
      en: "Service rooted in community, driven by people.",
      ur: "خدمت جس کی جڑیں کمیونٹی میں ہیں اور جسے لوگ آگے بڑھاتے ہیں۔",
    },
    text: {
      en: "Founded by residents of Khairpur Tamewali, Rising Hope Society runs grassroots welfare projects: food packages, shelter, health camps, education support and relief drives. Every one is carried by volunteer members and generous donors.",
      ur: "خیرپور ٹامے والی کے رہائشیوں کی قائم کردہ رائزنگ ہوپ سوسائٹی نچلی سطح پر فلاحی منصوبے چلاتی ہے: راشن پیکج، پناہ، میڈیکل کیمپ، تعلیمی معاونت اور ہنگامی امداد۔ ہر منصوبہ رضاکار ممبرز اور فیاض عطیہ دہندگان کے سہارے چلتا ہے۔",
    },
    badges: [
      { en: "Registered NGO", ur: "رجسٹرڈ این جی او" },
      { en: "Khairpur Tamewali", ur: "خیرپور ٹامے والی" },
      { en: "Community driven", ur: "کمیونٹی کی قیادت میں" },
    ],
    noteTitle: { en: "Community first", ur: "سب سے پہلے کمیونٹی" },
    noteText: {
      en: "Every project begins and ends with the people of our community in mind. We serve without discrimination.",
      ur: "ہر منصوبہ ہماری کمیونٹی کے لوگوں کو سامنے رکھ کر شروع اور مکمل ہوتا ہے۔ ہم بلا امتیاز خدمت کرتے ہیں۔",
    },
  },
  services: {
    label: { en: "What we offer", ur: "ہماری خدمات" },
    heading: { en: "Services made simple, for everyone.", ur: "سب کے لیے آسان خدمات۔" },
    text: {
      en: "Join, get help, donate and stay informed, all in one place.",
      ur: "رکنیت، امداد، عطیات اور تازہ معلومات، سب ایک ہی جگہ۔",
    },
    items: [
      {
        icon: "card",
        title: { en: "Online membership", ur: "آن لائن رکنیت" },
        text: {
          en: "Register with your CNIC and get a membership card with a QR code.",
          ur: "شناختی کارڈ سے رجسٹر ہوں اور کیو آر کوڈ والا ممبرشپ کارڈ حاصل کریں۔",
        },
        href: "/members",
      },
      {
        icon: "shield",
        title: { en: "Verify and donation record", ur: "تصدیق اور عطیہ ریکارڈ" },
        text: {
          en: "Verify your certificate and see your donation record with your CNIC and date of birth.",
          ur: "شناختی کارڈ اور تاریخ پیدائش سے اپنا سرٹیفکیٹ تصدیق کریں اور عطیات کا ریکارڈ دیکھیں۔",
        },
        href: "/members",
      },
      {
        icon: "lifebuoy",
        title: { en: "Help desk", ur: "ہیلپ ڈیسک" },
        text: {
          en: "Apply for help online and track your case at any time.",
          ur: "مدد کے لیے آن لائن درخواست دیں اور اپنے کیس کی صورتحال کسی بھی وقت دیکھیں۔",
        },
        href: "/help",
      },
      {
        icon: "heart",
        title: { en: "Donate online", ur: "آن لائن عطیہ" },
        text: {
          en: "See our bank accounts and donate with confidence.",
          ur: "ہمارے بینک اکاؤنٹس دیکھیں اور اعتماد کے ساتھ عطیہ دیں۔",
        },
        href: "/donate",
      },
      {
        icon: "camera",
        title: { en: "Our work", ur: "ہمارا کام" },
        text: {
          en: "Browse our work history with photos and videos.",
          ur: "ہماری سرگرمیوں کی تصاویر اور ویڈیوز دیکھیں۔",
        },
        href: "/work",
      },
    ],
  },
  closing: {
    heading: { en: "Help us reach the next family.", ur: "اگلے خاندان تک پہنچنے میں ہماری مدد کریں۔" },
    text: {
      en: "Give, volunteer or become a member. Every kind of support keeps this work going.",
      ur: "عطیہ دیں، رضاکار بنیں یا ممبر بنیں۔ ہر طرح کا تعاون اس کام کو جاری رکھتا ہے۔",
    },
  },
};

/* ───────── Donate page ───────── */
export type DonateContent = {
  heading: Bi;
  subheading: Bi;
  detail: Bi;
  noBanks: Bi;
  areasHeading: Bi;
  areasText: Bi;
  areas: { title: Bi; text: Bi }[];
};

export const defaultDonate: DonateContent = {
  heading: { en: "Choose any bank to donate", ur: "عطیہ دینے کے لیے کوئی بھی بینک چنیں" },
  subheading: {
    en: "All accounts are held in the name of Rising Hope Society and monitored transparently.",
    ur: "تمام اکاؤنٹس رائزنگ ہوپ سوسائٹی کے نام پر ہیں اور شفاف طریقے سے دیکھے جاتے ہیں۔",
  },
  detail: {
    en: "After donating, please share your payment slip or screenshot on WhatsApp so we can send you a thank-you receipt.",
    ur: "عطیہ دینے کے بعد اپنی ادائیگی کی رسید یا اسکرین شاٹ واٹس ایپ پر بھیجیں تاکہ ہم آپ کو شکریے کی رسید بھیج سکیں۔",
  },
  noBanks: {
    en: "Bank details will appear here soon. Until then, message us on WhatsApp and we will share them.",
    ur: "بینک کی تفصیل جلد یہاں نظر آئے گی۔ تب تک واٹس ایپ پر پیغام کریں، ہم تفصیل بھیج دیں گے۔",
  },
  areasHeading: { en: "Where your donation goes", ur: "آپ کا عطیہ کہاں جاتا ہے" },
  areasText: {
    en: "We work in the areas below. After you donate, we send you a thank-you receipt.",
    ur: "ہم نیچے دیے گئے شعبوں میں کام کرتے ہیں۔ عطیہ دینے کے بعد ہم آپ کو شکریے کی رسید بھیجتے ہیں۔",
  },
  areas: [
    { title: { en: "Food packages", ur: "راشن پیکج" }, text: { en: "Groceries for families who need them.", ur: "ضرورت مند خاندانوں کے لیے راشن۔" } },
    { title: { en: "Shelter", ur: "پناہ" }, text: { en: "Support for families without safe housing.", ur: "محفوظ رہائش سے محروم خاندانوں کی مدد۔" } },
    { title: { en: "Health camps", ur: "میڈیکل کیمپ" }, text: { en: "Medical camps and help with treatment.", ur: "میڈیکل کیمپ اور علاج میں مدد۔" } },
    { title: { en: "Education", ur: "تعلیم" }, text: { en: "Learning support for students.", ur: "طلبہ کے لیے تعلیمی معاونت۔" } },
    { title: { en: "Relief drives", ur: "ہنگامی امداد" }, text: { en: "Quick help when emergencies hit.", ur: "ہنگامی حالات میں فوری مدد۔" } },
  ],
};

/* ───────── Legal pages ───────── */
export type LegalSection = { heading: Bi; paragraphs?: Bi[]; items?: Bi[] };
export type LegalContent = { title: Bi; updated: Bi; intro: Bi; sections: LegalSection[] };

export const defaultPrivacy: LegalContent = {
  title: { en: "Privacy policy", ur: "پرائیویسی پالیسی" },
  updated: { en: "Last updated: 1 December 2026", ur: "آخری تبدیلی: 1 دسمبر 2026" },
  intro: {
    en: "Rising Hope Society (RHS) is a community welfare organisation in Khairpur Tamewali, Bahawalpur. This page explains what personal information we collect on this website, why we collect it, and how we handle it.",
    ur: "رائزنگ ہوپ سوسائٹی (آر ایچ ایس) خیرپور ٹامے والی، بہاولپور کی ایک فلاحی تنظیم ہے۔ اس صفحے پر بتایا گیا ہے کہ ہم اس ویب سائٹ پر کون سی ذاتی معلومات لیتے ہیں، کیوں لیتے ہیں اور ان کا کیا کرتے ہیں۔",
  },
  sections: [
    {
      heading: { en: "What we collect", ur: "ہم کیا معلومات لیتے ہیں" },
      paragraphs: [{ en: "We only collect what you type into our forms.", ur: "ہم صرف وہی معلومات لیتے ہیں جو آپ فارم میں خود لکھتے ہیں۔" }],
      items: [
        { en: "Membership registration: full name, father or husband name, CNIC, date of birth, gender, mobile number, email, address, province, profession, membership type and a passport-size photo.", ur: "رکنیت کی رجسٹریشن: پورا نام، والد یا شوہر کا نام، شناختی کارڈ نمبر، تاریخ پیدائش، جنس، موبائل نمبر، ای میل، پتہ، صوبہ، پیشہ، رکنیت کی قسم اور پاسپورٹ سائز تصویر۔" },
        { en: "Help requests: the same identity and contact details, plus the kind of help you need and the amount required.", ur: "امداد کی درخواست: یہی شناختی اور رابطے کی تفصیل، اور مطلوبہ مدد کی قسم اور رقم۔" },
        { en: "Contact form: your name, email and message.", ur: "رابطہ فارم: آپ کا نام، ای میل اور پیغام۔" },
      ],
    },
    {
      heading: { en: "Why we collect it", ur: "ہم یہ معلومات کیوں لیتے ہیں" },
      items: [
        { en: "To register members and issue membership cards and certificates.", ur: "ممبرز کو رجسٹر کرنے اور ممبرشپ کارڈ اور سرٹیفکیٹ جاری کرنے کے لیے۔" },
        { en: "To review help requests and contact the people who applied.", ur: "امداد کی درخواستیں دیکھنے اور درخواست گزاروں سے رابطہ کرنے کے لیے۔" },
        { en: "To let a member verify their certificate and see their own donation record using their CNIC and date of birth.", ur: "ممبر کو شناختی کارڈ اور تاریخ پیدائش سے اپنا سرٹیفکیٹ تصدیق کرنے اور اپنا عطیات کا ریکارڈ دیکھنے کی سہولت دینے کے لیے۔" },
        { en: "To reply to your messages and send receipts for donations.", ur: "آپ کے پیغامات کا جواب دینے اور عطیات کی رسیدیں بھیجنے کے لیے۔" },
      ],
    },
    {
      heading: { en: "What we show publicly", ur: "عوام کو کیا دکھایا جاتا ہے" },
      paragraphs: [{ en: "Public pages show only totals and our own news and photos. We do not publish your CNIC, phone number, address or photo on public pages.", ur: "عوامی صفحات پر صرف مجموعی اعداد اور ہماری اپنی خبریں اور تصاویر دکھائی جاتی ہیں۔ آپ کا شناختی کارڈ نمبر، فون نمبر، پتہ یا تصویر عوامی صفحات پر شائع نہیں کی جاتی۔" }],
    },
    {
      heading: { en: "Where your data is stored", ur: "آپ کا ڈیٹا کہاں محفوظ ہے" },
      paragraphs: [{ en: "Your information is stored with Supabase (database) and Cloudflare (uploaded photos and files). These services process data on our behalf. Only authorised RHS staff can open the admin panel.", ur: "آپ کی معلومات سپابیس (ڈیٹا بیس) اور کلاؤڈ فلیئر (اپ لوڈ کی گئی تصاویر اور فائلیں) میں محفوظ ہوتی ہیں۔ یہ سروسز ہماری طرف سے ڈیٹا سنبھالتی ہیں۔ ایڈمن پینل صرف مجاز آر ایچ ایس عملہ کھول سکتا ہے۔" }],
    },
    {
      heading: { en: "Sharing", ur: "معلومات کی شراکت" },
      paragraphs: [{ en: "We do not sell your information. We share it only when the law requires it or when it is needed to deliver help to you.", ur: "ہم آپ کی معلومات فروخت نہیں کرتے۔ ہم انہیں صرف اس وقت شیئر کرتے ہیں جب قانون تقاضا کرے یا آپ تک مدد پہنچانے کے لیے ضروری ہو۔" }],
    },
    {
      heading: { en: "Your choices", ur: "آپ کا اختیار" },
      paragraphs: [{ en: "You can ask us to correct or delete your information at any time. Write to risinghopesociety@gmail.com or message us on WhatsApp, and tell us the CNIC you registered with.", ur: "آپ کسی بھی وقت اپنی معلومات درست یا حذف کرنے کا کہہ سکتے ہیں۔ risinghopesociety@gmail.com پر لکھیں یا واٹس ایپ پر پیغام کریں، اور بتائیں کہ آپ نے کس شناختی کارڈ نمبر سے رجسٹریشن کی تھی۔" }],
    },
    {
      heading: { en: "Changes", ur: "تبدیلیاں" },
      paragraphs: [{ en: "If we change this policy, we will update the date at the top of this page.", ur: "اگر ہم یہ پالیسی بدلیں گے تو اس صفحے کے اوپر تاریخ بدل دیں گے۔" }],
    },
  ],
};

export const defaultTerms: LegalContent = {
  title: { en: "Terms of use", ur: "استعمال کی شرائط" },
  updated: { en: "Last updated: 1 December 2026", ur: "آخری تبدیلی: 1 دسمبر 2026" },
  intro: {
    en: "By using this website you agree to the terms below. If you do not agree, please do not use the site.",
    ur: "اس ویب سائٹ کو استعمال کرنے کا مطلب ہے کہ آپ نیچے دی گئی شرائط سے متفق ہیں۔ اگر آپ متفق نہیں ہیں تو براہِ کرم سائٹ استعمال نہ کریں۔",
  },
  sections: [
    {
      heading: { en: "About this site", ur: "اس سائٹ کے بارے میں" },
      paragraphs: [{ en: "This website is run by Rising Hope Society (RHS), Khairpur Tamewali, Bahawalpur, Pakistan. It lets people join as members, apply for help, find our bank details to donate, and read our news and stories.", ur: "یہ ویب سائٹ رائزنگ ہوپ سوسائٹی (آر ایچ ایس)، خیرپور ٹامے والی، بہاولپور، پاکستان چلاتی ہے۔ اس پر لوگ ممبر بن سکتے ہیں، امداد کے لیے درخواست دے سکتے ہیں، عطیہ کے لیے ہمارے بینک کی تفصیل دیکھ سکتے ہیں، اور ہماری خبریں اور کہانیاں پڑھ سکتے ہیں۔" }],
    },
    {
      heading: { en: "Giving accurate information", ur: "درست معلومات دینا" },
      paragraphs: [{ en: "Please give true and complete details in every form. Membership or help requests with false information can be rejected or cancelled.", ur: "ہر فارم میں سچی اور مکمل معلومات دیں۔ غلط معلومات والی رکنیت یا امداد کی درخواستیں مسترد یا منسوخ کی جا سکتی ہیں۔" }],
    },
    {
      heading: { en: "Membership and help requests", ur: "رکنیت اور امداد کی درخواستیں" },
      items: [
        { en: "Submitting a form does not guarantee membership or help. Each request is reviewed by RHS.", ur: "فارم جمع کرانے سے رکنیت یا امداد کی ضمانت نہیں ملتی۔ ہر درخواست آر ایچ ایس دیکھتی ہے۔" },
        { en: "RHS decides how and when help is given, based on need and the funds available.", ur: "مدد کب اور کیسے دی جائے، یہ آر ایچ ایس ضرورت اور دستیاب فنڈز کے مطابق طے کرتی ہے۔" },
        { en: "Membership can be suspended or ended if a member breaks these terms or misuses the society's name.", ur: "اگر کوئی ممبر ان شرائط کی خلاف ورزی کرے یا سوسائٹی کے نام کا غلط استعمال کرے تو اس کی رکنیت معطل یا ختم کی جا سکتی ہے۔" },
      ],
    },
    {
      heading: { en: "Donations", ur: "عطیات" },
      paragraphs: [{ en: "Donations are made directly to the bank accounts shown on our Donate page. After donating, please send your payment slip to us on WhatsApp so we can send a receipt. RHS will only ask you to pay into the accounts listed on this website.", ur: "عطیات براہِ راست ہمارے عطیہ کے صفحے پر دیے گئے بینک اکاؤنٹس میں دیے جاتے ہیں۔ عطیہ دینے کے بعد اپنی رسید واٹس ایپ پر بھیجیں تاکہ ہم رسید جاری کر سکیں۔ آر ایچ ایس آپ سے صرف اسی ویب سائٹ پر درج اکاؤنٹس میں رقم جمع کرانے کا کہے گی۔" }],
    },
    {
      heading: { en: "Using the site", ur: "سائٹ کا استعمال" },
      paragraphs: [{ en: "Please do not try to break into the admin panel, copy other people's data, or upload harmful files. Photos and text on this site belong to RHS or to the people shown, and should not be reused without permission.", ur: "براہِ کرم ایڈمن پینل میں گھسنے، دوسروں کا ڈیٹا نقل کرنے یا نقصان دہ فائلیں اپ لوڈ کرنے کی کوشش نہ کریں۔ اس سائٹ کی تصاویر اور تحریر آر ایچ ایس یا دکھائے گئے افراد کی ملکیت ہیں اور اجازت کے بغیر دوبارہ استعمال نہیں ہونی چاہئیں۔" }],
    },
    {
      heading: { en: "Limits", ur: "حدود" },
      paragraphs: [{ en: "We work to keep this site accurate and available, but we cannot promise it will always be error-free or online.", ur: "ہم سائٹ کو درست اور دستیاب رکھنے کی کوشش کرتے ہیں، لیکن یہ وعدہ نہیں کر سکتے کہ یہ ہمیشہ بغیر غلطی کے یا آن لائن رہے گی۔" }],
    },
    {
      heading: { en: "Contact", ur: "رابطہ" },
      paragraphs: [{ en: "Questions about these terms? Email risinghopesociety@gmail.com.", ur: "ان شرائط کے بارے میں سوال ہو تو risinghopesociety@gmail.com پر ای میل کریں۔" }],
    },
  ],
};
