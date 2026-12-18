"use client";
import { useState } from "react";
import { safeJsonLd } from "@/lib/jsonLd";

const COLORS = ["#15803d", "#b45309", "#0f766e", "#1d4ed8", "#be123c"];

const TYPES = [
  { id: "ghee-honey", bn: "ঘি-মধু", en: "Ghee & honey", items: [["🍯", "খাঁটি মধু", "Pure honey"], ["🧈", "গাওয়া ঘি", "Cow ghee"], ["🫙", "সরিষার তেল", "Mustard oil"], ["🟤", "খেজুরের গুড়", "Date jaggery"]] },
  { id: "poultry", bn: "হাঁস-মুরগি", en: "Poultry", items: [["🦆", "হাঁসের বাচ্চা", "Ducklings"], ["🐥", "মুরগির বাচ্চা", "Chicks"], ["🥚", "দেশি ডিম", "Farm eggs"], ["🐓", "দেশি মুরগি", "Local chicken"]] },
  { id: "fish", bn: "মাছ", en: "Fish", items: [["🐟", "রুই মাছ", "Rohu"], ["🐠", "তেলাপিয়া", "Tilapia"], ["🦐", "চিংড়ি", "Prawn"], ["🎣", "মাছের পোনা", "Fish fry"]] },
  { id: "nursery", bn: "নার্সারি", en: "Nursery", items: [["🥭", "আমের চারা", "Mango sapling"], ["🌹", "গোলাপ", "Rose plant"], ["🌿", "ঔষধি গাছ", "Herbal plant"], ["🌱", "সবজির বীজ", "Veg seeds"]] },
];

const T = {
  bn: {
    h1: "কৃষি ও খামার ব্যবসার ওয়েবসাইট ডেভেলপমেন্ট",
    intro: "আমি কমল, নিজেও কৃষক, আবার ডেভেলপারও। ঘি-মধু, হাঁস-মুরগি, মাছ বা নার্সারি, আপনার খামারের জন্য ল্যান্ডিং পেজ ও ই-কমার্স ওয়েবসাইট বানাই।",
    name: "আপনার খামারের নাম", sample: "সবুজ খামার", color: "রং বাছুন", type: "ব্যবসার ধরন",
    order: "অর্ডার করুন", cta: "এই রকম সাইট চাই", note: "এটা নমুনা। আসল ডিজাইন আপনার পণ্য অনুযায়ী হবে।",
    msg: (n: string, t: string, c: string) => `আসসালামু আলাইকুম, আমি এই রকম সাইট চাই।\nনাম: ${n}\nধরন: ${t}\nরং: ${c}`,
  },
  en: {
    h1: "Website development for farms and agro businesses",
    intro: "I am Kamol, a farmer and a developer. I build landing pages and ecommerce websites for honey and ghee sellers, poultry farms, fish farms and nurseries.",
    name: "Your farm name", sample: "Green Farm", color: "Pick a color", type: "Business type",
    order: "Order", cta: "I want a site like this", note: "This is a sample. The real design follows your products.",
    msg: (n: string, t: string, c: string) => `Hello, I want a site like this.\nName: ${n}\nType: ${t}\nColor: ${c}`,
  },
};

export default function LiveDemoHero({ whatsapp, locale = "bn" }: { whatsapp: string; locale?: "bn" | "en" }) {
  const t = T[locale];
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [type, setType] = useState(TYPES[0]);
  const shop = name.trim() || t.sample;
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(t.msg(shop, type[locale], color))}`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: t.h1,
    description: t.intro,
    serviceType: "Agriculture website development",
    areaServed: "BD",
    url: `https://farmerkamol.com${locale === "en" ? "/en" : ""}/development`,
    provider: { "@type": "Person", name: "Kamol Kumar Mahato", url: "https://farmerkamol.com" },
  };

  return (
    <section className="max-w-5xl mx-auto px-4 pt-10 md:pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(ld) }} />
      <h1 className="text-3xl md:text-5xl font-bold leading-tight text-white">{t.h1}</h1>
      <p className="mt-4 max-w-2xl text-slate-300 md:text-lg leading-relaxed">{t.intro}</p>

      <div className="mt-8 grid md:grid-cols-2 gap-8 items-start">
        <div className="space-y-5">
          <label className="block text-sm font-bold text-slate-200">
            {t.name}
            <input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} placeholder={t.sample}
              className="mt-2 w-full rounded-xl bg-slate-800 border border-slate-600 px-4 py-3 text-base text-white outline-none focus:border-blue-400" />
          </label>
          <div>
            <p className="text-sm font-bold text-slate-200">{t.color}</p>
            <div className="mt-2 flex gap-3">
              {COLORS.map((c) => (
                <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => setColor(c)}
                  style={{ background: c }} className={`w-10 h-10 rounded-full ${color === c ? "ring-4 ring-white/80" : ""}`} />
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-200">{t.type}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TYPES.map((x) => (
                <button key={x.id} type="button" aria-pressed={type.id === x.id} onClick={() => setType(x)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold border ${type.id === x.id ? "bg-blue-700 border-blue-500 text-white" : "border-slate-600 text-slate-300"}`}>
                  {x[locale]}
                </button>
              ))}
            </div>
          </div>
          <a href={href} target="_blank" rel="noopener noreferrer"
            className="block text-center rounded-xl bg-white text-slate-900 font-bold py-3">{t.cta}</a>
        </div>

        <div>
          <div className="mx-auto w-full max-w-[280px] rounded-[2rem] border-8 border-slate-700 bg-white text-slate-800 overflow-hidden">
            <div style={{ background: color }} className="px-4 py-4 text-center font-bold text-white truncate">{shop}</div>
            <div className="grid grid-cols-2 gap-3 p-3">
              {type.items.map(([icon, bn, en]) => (
                <div key={en} className="rounded-xl border border-slate-200 p-2 text-center">
                  <div className="text-3xl">{icon}</div>
                  <p className="mt-1 text-xs font-bold">{locale === "bn" ? bn : en}</p>
                  <p style={{ background: color }} className="mt-2 rounded-md py-1 text-[11px] font-bold text-white">{t.order}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-3 text-center text-xs text-slate-400">{t.note}</p>
        </div>
      </div>

      <pre className="mt-6 overflow-x-auto rounded-xl bg-slate-950 border border-slate-700 p-4 text-sm text-slate-400 font-mono">
        {"export const siteConfig = {\n"}
        {([["name", shop], ["color", color], ["type", type.id]] as const).map(([k, v]) => (
          <span key={k}>{`  ${k}: `}<span key={v} className="text-green-300 animate-pulse [animation-iteration-count:1]">{JSON.stringify(v)}</span>{",\n"}</span>
        ))}
        {"};"}
      </pre>
    </section>
  );
}
