// হোমের স্বাগতম/অফার পপআপ — তথ্য ডাটাবেসে JSON টেক্সট হিসেবে থাকে (SystemControlCenter.welcomePopup)
export type PopupMode = "GREETING" | "OFFER"; // GREETING = ১২ ঘণ্টায় একবার, OFFER = প্রতি ভিজিটে একবার

export type PopupLangData = { image: string; text: string; link: string };

export type WelcomePopupData = {
  enabled: boolean;
  mode: PopupMode;
  bn: PopupLangData;
  en: PopupLangData;
  updatedAt: string | null;
};

// পপআপ কম্পোনেন্টে যা পাঠানো হবে (ভাষা বেছে নেওয়ার পর)
export type PopupContent = {
  mode: PopupMode;
  image: string;
  text: string;
  link: string;
  version: string;
};

const emptyLang = (): PopupLangData => ({ image: "", text: "", link: "" });

export function emptyWelcomePopup(): WelcomePopupData {
  return {
    enabled: false,
    mode: "GREETING",
    bn: emptyLang(),
    en: emptyLang(),
    updatedAt: null,
  };
}

function cleanText(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// যেকোনো লিংক চলবে — ভেতরের পথ (/shop), https লিংক, YouTube, WhatsApp, tel: ইত্যাদি।
// https ছাড়া লিখলে (যেমন youtu.be/abc) নিজে https:// বসিয়ে নেবে।
// শুধু javascript:, data:, vbscript: বাদ — এগুলো নিরাপত্তার ঝুঁকি।
function cleanUrl(v: unknown): string {
    const s = cleanText(v, 500);
    if (!s) return "";
    if (/^(javascript|data|vbscript):/i.test(s)) return "";
    if (s.startsWith("//")) return `https:${s}`;
    if (s.startsWith("/")) return s;
    if (/^(https?:|tel:|mailto:|sms:)/i.test(s)) return s;
    return `https://${s}`;
  }

function cleanLang(v: unknown): PopupLangData {
  const src =
    v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  return {
    image: cleanUrl(src.image),
    text: cleanText(src.text, 600),
    link: cleanUrl(src.link),
  };
}

// যেকোনো ইনপুট (ডাটাবেসের টেক্সট বা ফর্মের মান) থেকে নিরাপদ ডেটা বানায়
export function cleanWelcomePopup(input: unknown): WelcomePopupData {
  const out = emptyWelcomePopup();
  if (!input || typeof input !== "object") return out;
  const src = input as Record<string, unknown>;
  out.enabled = src.enabled === true;
  out.mode = src.mode === "OFFER" ? "OFFER" : "GREETING";
  out.bn = cleanLang(src.bn);
  out.en = cleanLang(src.en);
  out.updatedAt =
    typeof src.updatedAt === "string" ? src.updatedAt : null;
  return out;
}

export function parseWelcomePopup(
  raw: string | null | undefined,
): WelcomePopupData {
  if (!raw) return emptyWelcomePopup();
  try {
    return cleanWelcomePopup(JSON.parse(raw));
  } catch {
    return emptyWelcomePopup();
  }
}

// ভাষা অনুযায়ী কনটেন্ট বাছা। ইংরেজিতে ছবি ও লেখা দুটোই ফাঁকা থাকলে বাংলাটা নেবে।
// বন্ধ থাকলে বা দেখানোর কিছু না থাকলে null — তখন আগের শুভেচ্ছা লেখাই দেখাবে।
export function pickPopupContent(
  data: WelcomePopupData,
  locale: "bn" | "en",
): PopupContent | null {
  if (!data.enabled) return null;
  const own = data[locale];
  const src = own.image || own.text ? own : data.bn;
  if (!src.image && !src.text) return null;
  return {
    mode: data.mode,
    image: src.image,
    text: src.text,
    link: src.link,
    version: data.updatedAt ?? "0",
  };
}