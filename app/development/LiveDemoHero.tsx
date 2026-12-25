"use client";
import { useState } from "react";
import { safeJsonLd } from "@/lib/jsonLd";
import HeroPhoto from "./HeroPhoto";
import Reveal from "../invest/Reveal";

const COLORS = ["#166534", "#b45309", "#0f766e", "#1d4ed8", "#be123c"];
const LOGO_IMG = "/dev/farmer-kamol-logo.webp";
const LOGOS = ["FK", "🌾", "🍯", "🦆", "🐟", "🐄", "🌱", "🥭"];
type L = [string, string];
const TYPES: { id: string; bn: string; en: string; items: [string, L, string][] }[] = [
  { id: "ghee-honey", bn: "ঘি-মধু", en: "Ghee & honey", items: [["🧈", ["গাওয়া ঘি", "Cow ghee"], "1650"], ["🍯", ["প্রাকৃতিক মধু", "Natural honey"], "900"], ["🫙", ["সরিষার তেল", "Mustard oil"], "420"], ["🟤", ["খেজুরের গুড়", "Date jaggery"], "380"]] },
  { id: "poultry", bn: "হাঁস-মুরগি", en: "Poultry", items: [["🦆", ["হাঁসের বাচ্চা", "Ducklings"], "75"], ["🐥", ["মুরগির বাচ্চা", "Chicks"], "60"], ["🥚", ["দেশি ডিম (হালি)", "Farm eggs"], "56"], ["🐓", ["দেশি মুরগি", "Local hen"], "650"]] },
  { id: "fish", bn: "মাছ", en: "Fish", items: [["🐟", ["রুই মাছ", "Rohu"], "320"], ["🐠", ["তেলাপিয়া", "Tilapia"], "230"], ["🦐", ["চিংড়ি", "Prawn"], "750"], ["🎣", ["মাছের পোনা", "Fish fry"], "1"]] },
  { id: "nursery", bn: "নার্সারি", en: "Nursery", items: [["🥭", ["আমের চারা", "Mango sapling"], "250"], ["🌹", ["গোলাপ", "Rose plant"], "120"], ["🌿", ["ঔষধি গাছ", "Herbal plant"], "150"], ["🌱", ["সবজির বীজ", "Veg seeds"], "40"]] },
];
const T = {
  bn: {
    h1: "কৃষি ও খামারের ওয়েবসাইট, কৃষকের হাতে বানানো",
    intro: "আমি কমল, মূলত কৃষক। নিজের খামারের ওয়েবসাইট নিজেই বানিয়ে চালাচ্ছি। আপনার ঘি-মধু, হাঁস-মুরগি, মাছ বা নার্সারির জন্যও ল্যান্ডিং পেজ ও ই-কমার্স ওয়েবসাইট বানিয়ে দিই।",
    alt: "কৃষক কমল কুমার মাহাতো ল্যাপটপে ওয়েবসাইট বানাচ্ছেন", talk: "WhatsApp-এ কথা বলুন", demo: "ডেমো দেখুন", demoSub: "শুরুতে আমার সাইটই দেখাচ্ছে। নিচে নিজের নাম, ট্যাগলাইন, লোগো ও রং বদলে দেখুন।",
    name: "খামারের নাম", tag: "ট্যাগলাইন", logo: "লোগো", color: "রং", type: "ব্যবসার ধরন",
    mobile: "মোবাইল", desktop: "ডেস্কটপ", def: { name: "Farmer Kamol", tag: "খামার থেকে আপনার দরজায়" },
    cats: ["সব পণ্য"], cart: "Add to Cart", order: "অর্ডার করুন", per: "৳", nav: ["হোম", "মেনু", "সার্চ", "ট্র্যাক", "অ্যাকাউন্ট"], menu: ["হোম", "শপ", "ব্লগ", "যোগাযোগ"],
    cta: "এই রকম সাইট চাই", note: "এটা নমুনা। আসল ডিজাইন আপনার পণ্য অনুযায়ী হবে।",
    msg: (n: string, tg: string, ty: string) => `Hello Farmer Kamol, আমি এই রকম সাইট চাই।\nনাম: ${n}\nট্যাগলাইন: ${tg}\nধরন: ${ty}`,
  },
  en: {
    h1: "Farm and agro websites, built by a farmer",
    intro: "I am Kamol, a farmer first. I built and run my own farm website myself. I can build a landing page or ecommerce website for your honey and ghee, poultry, fish or nursery business too.",
    alt: "Farmer Kamol Kumar Mahato building a website on his laptop", talk: "Chat on WhatsApp", demo: "See the demo", demoSub: "It starts with my own site. Change the name, tagline, logo and color below.",
    name: "Farm name", tag: "Tagline", logo: "Logo", color: "Color", type: "Business type",
    mobile: "Mobile", desktop: "Desktop", def: { name: "Farmer Kamol", tag: "From the farm to your door" },
    cats: ["All products"], cart: "Add to Cart", order: "Order now", per: "৳", nav: ["Home", "Menu", "Search", "Track", "Account"], menu: ["Home", "Shop", "Blog", "Contact"],
    cta: "I want a site like this", note: "This is a sample. The real design follows your products.",
    msg: (n: string, tg: string, ty: string) => `Hello, I want a site like this.\nName: ${n}\nTagline: ${tg}\nType: ${ty}`,
  },
};

export default function LiveDemoHero({ whatsapp, locale = "bn" }: { whatsapp: string; locale?: "bn" | "en" }) {
  const t = T[locale];
  const [demoLang, setDemoLang] = useState<"bn" | "en">(locale);
  const p = T[demoLang], li = demoLang === "bn" ? 0 : 1;
  const [name, setName] = useState(""), [tag, setTag] = useState("");
  const [color, setColor] = useState(COLORS[0]), [logo, setLogo] = useState(LOGOS[0]);
  const [fkOk, setFkOk] = useState(true);
  const [type, setType] = useState(TYPES[0]), [view, setView] = useState<"m" | "d">("m");
  const n = name.trim() || t.def.name, tg = tag.trim() || t.def.tag, desk = view === "d";
  const pn = name.trim() || p.def.name, ptg = tag.trim() || p.def.tag;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(t.msg(n, tg, type[locale]))}`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: t.h1,
    description: t.intro,
    serviceType: "Agriculture website development",
    areaServed: { "@type": "Country", name: "Bangladesh" },
    url: `https://farmerkamol.com${locale === "en" ? "/en" : ""}/development`,
    provider: {
      "@type": "Person",
      name: "Kamol Kumar Mahato",
      url: "https://farmerkamol.com",
      sameAs: [
        "https://www.facebook.com/komolmahato67",
        "https://github.com/Kamol-Mahato",
      ],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Raiganj",
        addressRegion: "Sirajganj",
        addressCountry: "BD",
      },
    },
  };
  const lab = "block text-sm font-bold text-slate-100";
  const inp =
    "mt-2 w-full rounded-xl bg-slate-800 border border-slate-600 px-4 py-3 text-base text-white outline-none transition duration-200 focus:border-green-400 focus:ring-2 focus:ring-green-400/20";
  const face = (v: string) =>
    v === "FK" && fkOk ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={LOGO_IMG} alt="" onError={() => setFkOk(false)} className="h-full w-full rounded-full object-cover" />
    ) : (
      v
    );
  const Logo = () => (
    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/95 text-sm font-bold text-green-900 ring-2 ring-yellow-300">{face(logo)}</span>
  );
  const Card = ({ it }: { it: (typeof type.items)[number] }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-2 text-center shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="text-3xl">{it[0]}</div>
      <p className="mt-1 text-xs font-bold text-slate-900">{it[1][li]}</p>
      <p className="text-[11px] font-bold text-slate-600">{p.per} {it[2]}</p>
      <p style={{ color }} className="mt-1 rounded-md border py-0.5 text-[10px] font-bold">{p.cart}</p>
      <p style={{ background: color }} className="mt-1 rounded-md py-1 text-[10px] font-bold text-white">{p.order}</p>
    </div>
  );

  return (
    <section className="max-w-5xl mx-auto px-4 pt-6 md:pt-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(ld) }} />

      {/* Hero card — ছবি এন্ট্রি অ্যানিমেশন HeroPhoto-তে */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-700 bg-slate-900">
        <div className="relative h-72 md:absolute md:inset-0 md:h-auto">
          <HeroPhoto src="/dev/kamol-hero.webp" alt={t.alt} />
        </div>
        <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-slate-950/95 via-slate-950/70 to-transparent md:block" />
        <div className="relative p-5 md:flex md:min-h-[460px] md:max-w-[58%] md:flex-col md:justify-center md:p-10">
          <h1 className="text-3xl font-bold leading-tight text-white md:text-5xl">{t.h1}</h1>
          <p className="mt-4 text-slate-200 md:text-lg leading-relaxed">{t.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-white px-5 py-3 font-bold text-slate-900 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">{t.talk}</a>
            <a href="#demo" className="rounded-xl border border-slate-400 px-5 py-3 font-bold text-white transition duration-200 hover:bg-white/10">{t.demo}</a>
          </div>
        </div>
      </div>

      {/* ── ডেমো সেকশন — Reveal অ্যানিমেশন ── */}
      <Reveal>
        <h2 id="demo" className="mt-12 scroll-mt-24 text-2xl font-bold text-white">{t.demo}</h2>
        <p className="mt-1 text-slate-300">{t.demoSub}</p>
      </Reveal>

      <div className="mt-6 grid gap-8 md:grid-cols-[1fr_1.2fr] items-start">
        <Reveal delay={80} className="space-y-5 order-2 md:order-1">
          <label className="block">
            <span className={lab}>{t.name}</span>
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder={t.def.name} className={inp} />
          </label>
          <label className="block">
            <span className={lab}>{t.tag}</span>
            <input value={tag} maxLength={40} onChange={(e) => setTag(e.target.value)} placeholder={t.def.tag} className={inp} />
          </label>
          <div>
            <p className={lab}>{t.logo}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {LOGOS.map((x) => (
                <button
                  key={x}
                  type="button"
                  aria-pressed={logo === x}
                  aria-label={`${t.logo}: ${x}`}
                  onClick={() => setLogo(x)}
                  className={`grid h-11 w-11 place-items-center rounded-full bg-white text-sm font-bold text-green-900 transition duration-200 hover:scale-110 ${logo === x ? "ring-4 ring-green-400 scale-105" : "hover:ring-2 hover:ring-green-300/50"}`}
                >
                  {face(x)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className={lab}>{t.color}</p>
            <div className="mt-2 flex gap-3">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={c}
                  aria-pressed={color === c}
                  onClick={() => setColor(c)}
                  style={{ background: c }}
                  className={`h-10 w-10 rounded-full transition duration-200 hover:scale-110 ${color === c ? "ring-4 ring-white/80 scale-105" : "hover:ring-2 hover:ring-white/40"}`}
                />
              ))}
            </div>
          </div>
          <div>
            <p className={lab}>{t.type}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TYPES.map((x) => (
                <button
                  key={x.id}
                  type="button"
                  aria-pressed={type.id === x.id}
                  onClick={() => setType(x)}
                  className={`rounded-lg border px-4 py-2 text-sm font-bold transition duration-200 hover:-translate-y-0.5 ${type.id === x.id ? "border-green-400 bg-green-700 text-white shadow-md" : "border-slate-500 text-slate-100 hover:border-slate-300 hover:bg-white/5"}`}
                >
                  {x[locale]}
                </button>
              ))}
            </div>
          </div>
          <a href={href} target="_blank" rel="noopener noreferrer" className="block rounded-xl bg-white py-3 text-center font-bold text-slate-900 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
            {t.cta}
          </a>
        </Reveal>

        <Reveal delay={140} className="order-1 md:order-2">
          <div className="mb-3 flex flex-wrap justify-center gap-2">
            <div className="flex overflow-hidden rounded-full border border-slate-500 text-sm font-bold">
              {(["bn", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={demoLang === l}
                  onClick={() => setDemoLang(l)}
                  className={`px-3 py-1.5 transition duration-200 ${demoLang === l ? "bg-green-700 text-white" : "text-slate-100 hover:bg-white/10"}`}
                >
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
            {(["m", "d"] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                className={`rounded-full px-4 py-1.5 text-sm font-bold transition duration-200 ${view === v ? "bg-white text-slate-900 shadow" : "border border-slate-500 text-slate-100 hover:bg-white/10"}`}
              >
                {v === "m" ? t.mobile : t.desktop}
              </button>
            ))}
          </div>
          <div className={`mx-auto overflow-hidden bg-[#f4fbf4] text-slate-800 transition-all duration-500 ${desk ? "w-full max-w-[560px] rounded-xl border-4 border-slate-600" : "w-full max-w-[280px] rounded-[2rem] border-8 border-slate-600"}`}>
            <div style={{ background: color }} className="flex items-center gap-2 px-3 py-2.5 text-white">
              {!desk && <span aria-hidden className="text-lg">☰</span>}
              <Logo />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="truncate text-sm font-bold">{pn}</p>
                <p className="truncate text-[10px] font-bold text-yellow-200">{ptg}</p>
              </div>
              {desk && (
                <div className="hidden gap-3 text-[11px] font-bold sm:flex">
                  {p.menu.map((m) => (
                    <span key={m}>{m}</span>
                  ))}
                </div>
              )}
              <span aria-hidden>🛒</span>
            </div>
            <div className="flex gap-2 overflow-hidden px-3 pt-3">
              {type.items.slice(0, desk ? 4 : 3).map((it) => (
                <span key={it[1][0]} className="whitespace-nowrap rounded-full border border-slate-300 bg-white px-3 py-1 text-[11px] font-bold">
                  {it[1][li]}
                </span>
              ))}
              <span style={{ background: color }} className="whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold text-white">
                {p.cats[0]}
              </span>
            </div>
            <div className={`grid gap-3 p-3 ${desk ? "grid-cols-4" : "grid-cols-2"}`}>
              {type.items.slice(0, desk ? 4 : 2).map((it) => (
                <Card key={it[1][0]} it={it} />
              ))}
            </div>
            {!desk && (
              <div style={{ background: color }} className="grid grid-cols-5 py-2 text-center text-[9px] font-bold text-white">
                {p.nav.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            )}
          </div>
          <p className="mt-3 text-center text-xs text-slate-300">{t.note}</p>
        </Reveal>
      </div>
    </section>
  );
}
