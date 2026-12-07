export const LOCALES = ["en", "ur"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}

export const dirOf = (l: Locale) => (l === "ur" ? "rtl" : "ltr");

/** A piece of editable text that exists in both languages. */
export type Bi = { en: string; ur: string };
export const t = (b: Bi, l: Locale) => (b[l] && b[l].trim() ? b[l] : b.en);

/** Fixed interface wording (menus, buttons). Page content lives in the CMS instead. */
export const UI = {
  nav: {
    home: { en: "Home", ur: "ہوم" },
    members: { en: "Members", ur: "رکنیت" },
    donate: { en: "Donate", ur: "عطیہ کریں" },
    help: { en: "Get help", ur: "امداد" },
    work: { en: "Our Work", ur: "ہمارا کام" },
    news: { en: "News", ur: "خبریں" },
    stories: { en: "Stories", ur: "کہانیاں" },
    team: { en: "Our Team", ur: "ہماری ٹیم" },
    contact: { en: "Contact Us", ur: "ہم سے رابطہ کریں" },
    more: { en: "More", ur: "مزید" },
    app: { en: "Android app", ur: "اینڈرائیڈ ایپ" },
  },
  common: {
    menu: { en: "Menu", ur: "مینو" },
    close: { en: "Close", ur: "بند کریں" },
    prev: { en: "Previous slide", ur: "پچھلی سلائیڈ" },
    next: { en: "Next slide", ur: "اگلی سلائیڈ" },
    pause: { en: "Pause slideshow", ur: "سلائیڈ شو روکیں" },
    play: { en: "Play slideshow", ur: "سلائیڈ شو چلائیں" },
    skip: { en: "Skip to content", ur: "مواد پر جائیں" },
    switchTo: { en: "اردو", ur: "English" },
    whatsapp: { en: "Chat on WhatsApp", ur: "واٹس ایپ پر بات کریں" },
    installApp: { en: "Download Android app", ur: "اینڈرائیڈ ایپ ڈاؤن لوڈ کریں" },
    howInstall: { en: "How to install", ur: "انسٹال کرنے کا طریقہ" },
    privacy: { en: "Privacy policy", ur: "پرائیویسی پالیسی" },
    terms: { en: "Terms", ur: "شرائط" },
    explore: { en: "Explore", ur: "دیکھیں" },
    community: { en: "Community", ur: "کمیونٹی" },
    contactUs: { en: "Contact Us", ur: "ہم سے رابطہ کریں" },
  },
} as const;
