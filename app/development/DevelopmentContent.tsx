"use client";
import { useState } from "react";
import Image from "next/image";
import {
  Check,
  Minus,
  Crown,
  Rocket,
  MessageCircle,
  Phone,
  Smartphone,
  Zap,
  LayoutDashboard,
  BarChart3,
  ArrowRight,
  ExternalLink,
  Lock,
  Globe,
  CreditCard,
  Truck,
  Code2,
  ShieldCheck,
  Users,
  Star,
} from "lucide-react";
import Reveal from "../invest/Reveal";
import LiveDemoHero from "./LiveDemoHero";

/* ───────────── ডেটা ───────────── */

type Feature = { text: string; included: boolean; highlight?: boolean };
type Plan = {
  name: string;
  tagline: string;
  badge: string;
  price: number;
  featured: boolean;
  features: Feature[];
};
type TabKey = "landing" | "ecommerce";

const TABS: { key: TabKey; label: string }[] = [
  { key: "landing", label: "ল্যান্ডিং পেজ" },
  { key: "ecommerce", label: "ই-কমার্স ওয়েবসাইট" },
];

type Extra = { text: string; highlight?: boolean };

function buildPlans(
  base: Feature[],
  extras: Extra[],
  pro: Omit<Plan, "features" | "featured">,
  premium: Omit<Plan, "features" | "featured">,
): Plan[] {
  return [
    {
      ...pro,
      featured: false,
      features: [
        ...base,
        ...extras.map((e) => ({ text: e.text, included: false })),
      ],
    },
    {
      ...premium,
      featured: true,
      features: [
        ...base.map((f) => ({ ...f, highlight: false })),
        ...extras.map((e) => ({
          text: e.text,
          included: true,
          highlight: e.highlight,
        })),
      ],
    },
  ];
}

const PLANS: Record<TabKey, Plan[]> = {
  landing: buildPlans(
    [
      { text: "মোবাইল-ফার্স্ট রেসপনসিভ ল্যান্ডিং পেজ", included: true },
      {
        text: "প্রফেশনাল ডিজাইন (আপনার ব্র্যান্ড কালারে)",
        included: true,
        highlight: true,
      },
      { text: "স্পষ্ট কল-টু-অ্যাকশন ও অর্ডার ফর্ম", included: true },
      { text: "ডেলিভারি চার্জ সেটআপ", included: true },
      { text: "Facebook Pixel ও GTM সেটআপ (ফ্রি)", included: true },
    ],
    [
      { text: "কনভারশন অপটিমাইজেশন", highlight: true },
      { text: "অটো কুরিয়ার ইন্টিগ্রেশন" },
      { text: "ফেক কাস্টমার ও আইপি ব্লক" },
    ],
    {
      name: "প্রফেশনাল প্যাকেজ",
      tagline: "নতুন ও ছোট ব্যবসার জন্য সেরা শুরু",
      badge: "স্টার্টআপের জন্য",
      price: 2000,
    },
    {
      name: "প্রিমিয়াম প্যাকেজ",
      tagline: "প্রফেশনালের সব ফিচারসহ আরও বেশি",
      badge: "সবচেয়ে জনপ্রিয়",
      price: 3000,
    },
  ),
  ecommerce: buildPlans(
    [
      {
        text: "পূর্ণাঙ্গ ই-কমার্স ওয়েবসাইট (শপ, কার্ট, চেকআউট)",
        included: true,
        highlight: true,
      },
      {
        text: "অ্যাডমিন ড্যাশবোর্ড: পণ্য, অর্ডার ও কাস্টমার ম্যানেজমেন্ট",
        included: true,
      },
      {
        text: "অর্ডার স্ট্যাটাস ট্র্যাকিং ও কাস্টমার ট্র্যাক পেজ",
        included: true,
      },
      { text: "ক্যাশ অন ডেলিভারি ও ডেলিভারি চার্জ সেটআপ", included: true },
      { text: "মোবাইল-ফার্স্ট ডিজাইন ও SEO-বান্ধব কাঠামো", included: true },
      {
        text: "Facebook Pixel, GTM ও Google Analytics সেটআপ",
        included: true,
      },
    ],
    [
      { text: "অনলাইন পেমেন্ট গেটওয়ে (বিকাশ, নগদ, কার্ড)", highlight: true },
      { text: "অটো কুরিয়ার ইন্টিগ্রেশন", highlight: true },
      { text: "লাইভ চ্যাট ও পুশ নোটিফিকেশন" },
      { text: "কুপন, ইনভয়েস ও অর্ডার CSV এক্সপোর্ট" },
      { text: "দ্বিভাষিক সাইট (বাংলা ও ইংরেজি)" },
      { text: "এজেন্ট অ্যাকাউন্ট ও রোলভিত্তিক অ্যাক্সেস" },
    ],
    {
      name: "প্রফেশনাল ই-কমার্স",
      tagline: "ছোট থেকে মাঝারি অনলাইন শপের জন্য",
      badge: "ব্যবসা শুরুর জন্য",
      price: 30000,
    },
    {
      name: "প্রিমিয়াম ই-কমার্স",
      tagline: "প্রফেশনালের সব ফিচারসহ আরও বেশি",
      badge: "সবচেয়ে জনপ্রিয়",
      price: 40000,
    },
  ),
};

const WHY = [
  {
    icon: Smartphone,
    title: "মোবাইল-ফার্স্ট ডিজাইন",
    text: "আপনার বেশিরভাগ ক্রেতা মোবাইল থেকেই আসেন। তাই প্রতিটা পেজ আগে মোবাইলের কথা ভেবে বানানো হয়।",
  },
  {
    icon: Zap,
    title: "হালকা ও দ্রুত লোডিং",
    text: "ভারী স্ক্রিপ্ট ও অপ্রয়োজনীয় অ্যানিমেশন বাদ দিয়ে সাইট হালকা রাখা হয়, যাতে ক্রেতা অপেক্ষা না করে।",
  },
  {
    icon: LayoutDashboard,
    title: "সহজ ম্যানেজমেন্ট",
    text: "অর্ডার, পণ্য ও কাস্টমার এক জায়গা থেকে সামলানোর মতো পরিষ্কার অ্যাডমিন প্যানেল।",
  },
  {
    icon: BarChart3,
    title: "মার্কেটিং-রেডি",
    text: "Pixel, GTM ও Analytics সেটআপ থাকায় বিজ্ঞাপনের ফল সঠিকভাবে মাপা যায়।",
  },
];

const STEPS = [
  {
    title: "যোগাযোগ ও প্যাকেজ নির্ধারণ",
    text: "আপনার ব্যবসা ও প্রয়োজন শুনে সঠিক প্যাকেজ ঠিক করা হয়।",
  },
  {
    title: "ডিজাইন ও কনটেন্ট",
    text: "আপনার ব্র্যান্ড কালার ও পণ্য অনুযায়ী ডিজাইন সাজানো হয়।",
  },
  {
    title: "ডেভেলপমেন্ট ও টেস্ট",
    text: "মোবাইল ও ডেস্কটপে সবকিছু যাচাই করে অর্ডার-ফ্লো পরীক্ষা করা হয়।",
  },
  {
    title: "লাইভ ও হ্যান্ডওভার",
    text: "সাইট চালু করে অ্যাডমিন প্যানেল ব্যবহারের নিয়ম বুঝিয়ে দেওয়া হয়।",
  },
];

const FAQS = [
  {
    q: "কৃষি বা খামারের ওয়েবসাইট কে বানিয়ে দেয়?",
    a: "কমল কুমার মাহাতো কৃষি ও খামার ব্যবসার ল্যান্ডিং পেজ এবং ই-কমার্স ওয়েবসাইট বানিয়ে দেন। farmerkamol.com তার নিজের খামারের সাইট, যা তিনি নিজেই বানিয়েছেন।",
  },
  {
    q: "ল্যান্ডিং পেজ আর ই-কমার্স ওয়েবসাইটের পার্থক্য কী?",
    a: "ল্যান্ডিং পেজ একটা বা অল্প কয়েকটা পণ্য বিক্রির জন্য এক পেজের সাইট, যেখানে সরাসরি অর্ডার ফর্ম থাকে। ই-কমার্স ওয়েবসাইটে অনেক পণ্য, কার্ট, চেকআউট, কাস্টমার অ্যাকাউন্ট ও পূর্ণ অ্যাডমিন প্যানেল থাকে।",
  },
  {
    q: "আমার জন্য কোনটা ঠিক হবে?",
    a: "একটা-দুটো পণ্য বা একটা অফার চালালে ল্যান্ডিং পেজই যথেষ্ট। নিয়মিত অনেক পণ্য বিক্রি করতে চাইলে ই-কমার্স ওয়েবসাইট নিন। বুঝতে না পারলে যোগাযোগ করুন, আপনার ব্যবসা শুনে পরামর্শ দেওয়া হবে।",
  },
  {
    q: "ডোমেইন ও হোস্টিং কি প্যাকেজের মূল্যের মধ্যে?",
    a: "প্যাকেজের মূল্য ডেভেলপমেন্টের জন্য। ডোমেইন ও হোস্টিংয়ের খরচ আলাদা, যোগাযোগের সময় বিস্তারিত জানিয়ে দেওয়া হবে।",
  },
  {
    q: "সিরাজগঞ্জ বা রায়গঞ্জ এলাকায় কি সার্ভিস দেন?",
    a: "হ্যাঁ। আমি রায়গঞ্জ, সিরাজগঞ্জ থেকে কাজ করি। সারা বাংলাদেশে অনলাইনে সার্ভিস দিই — ল্যান্ডিং পেজ থেকে পূর্ণ ই-কমার্স পর্যন্ত।",
  },
  {
    q: "কৃষি ব্যবসার জন্য কোন প্যাকেজ ভালো?",
    a: "ঘি-মধু, হাঁস-মুরগি, মাছ বা নার্সারির মতো ১–৪টা পণ্য থাকলে ল্যান্ডিং পেজ দিয়ে শুরু করা যায়। অনেক পণ্য ও নিয়মিত অর্ডার হলে ই-কমার্স প্যাকেজ নিন।",
  },
  {
    q: "কীভাবে প্যাকেজ নেব?",
    a: "যেকোনো প্যাকেজের নিচের বাটনে চাপ দিলে সরাসরি WhatsApp-এ কথা বলা যাবে। চাইলে ফোনেও যোগাযোগ করতে পারেন।",
  },
];

const WHY_ME = [
  {
    icon: Code2,
    title: "কৃষক + ডেভেলপার",
    text: "আমি নিজেই কৃষক। নিজের খামারের সাইট নিজে বানিয়ে চালাই — তাই আপনার ব্যবসার ব্যথা বুঝি।",
  },
  {
    icon: ShieldCheck,
    title: "রিয়েল লাইভ প্রুফ",
    text: "farmerkamol.com পুরোপুরি লাইভ: শপ, অর্ডার, পেমেন্ট, কুরিয়ার, অ্যাডমিন — সব চালু।",
  },
  {
    icon: Smartphone,
    title: "মোবাইল-ফার্স্ট",
    text: "বাংলাদেশের ক্রেতার বেশিরভাগ মোবাইল ব্যবহার করেন। তাই ডিজাইন আগে মোবাইলের জন্য।",
  },
  {
    icon: Users,
    title: "সাপোর্ট ও হ্যান্ডওভার",
    text: "সাইট চালু করে অ্যাডমিন প্যানেল ব্যবহার শিখিয়ে দিই। পরেও প্রশ্ন থাকলে সাহায্য করি।",
  },
];

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const digits = (s: string | number) =>
  String(s).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const stepNo = (i: number) => digits(String(i + 1).padStart(2, "0"));

const TECH = ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Supabase", "Prisma"];

const PROOF = [
  { icon: Globe, text: "দ্বিভাষিক সাইট (বাংলা ও ইংরেজি)" },
  { icon: CreditCard, text: "অনলাইন পেমেন্ট গেটওয়ে" },
  { icon: Truck, text: "অটো কুরিয়ার ইন্টিগ্রেশন" },
  { icon: MessageCircle, text: "লাইভ চ্যাট ও পুশ নোটিফিকেশন" },
];

function PlanCard({
  plan,
  tabLabel,
  whatsapp,
}: {
  plan: Plan;
  tabLabel: string;
  whatsapp: string;
}) {
  const message = `আসসালামু আলাইকুম, আমি "${tabLabel} — ${plan.name}" সম্পর্কে জানতে চাই।`;
  const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <article
      className={`relative flex flex-col h-full rounded-2xl overflow-hidden bg-white text-slate-800 animate-fadeIn transition-all duration-300 hover:-translate-y-1 ${
        plan.featured
          ? "ring-2 ring-blue-500/70 shadow-[0_0_44px_-14px_rgba(59,130,246,0.3)]"
          : "ring-1 ring-slate-700 shadow-xl"
      }`}
    >
      <div
        className={`px-6 pt-8 pb-6 text-center text-white ${
          plan.featured
            ? "bg-gradient-to-br from-[#1E3A8A] to-[#172554]"
            : "bg-slate-800"
        }`}
      >
        <span
          className={`inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full ${
            plan.featured
              ? "bg-white text-blue-700"
              : "bg-white/10 text-slate-200"
          }`}
        >
          {plan.badge}
        </span>
        <div className="mt-4 flex justify-center">
          <span
            className={`w-11 h-11 rounded-xl flex items-center justify-center ${
              plan.featured ? "bg-white/20" : "bg-white/10"
            }`}
          >
            {plan.featured ? (
              <Crown className="w-5 h-5 text-white" />
            ) : (
              <Rocket className="w-5 h-5 text-blue-300" />
            )}
          </span>
        </div>
        <h3 className="mt-3 text-2xl font-bold">{plan.name}</h3>
        <p
          className={`mt-1 text-sm min-h-5 ${
            plan.featured ? "text-blue-50" : "text-slate-300"
          }`}
        >
          {plan.tagline}
        </p>
      </div>

      <ul className="flex-1 px-6 py-6 space-y-3">
        {plan.features.map((f) => (
          <li
            key={f.text}
            className={`flex items-start gap-2.5 text-[15px] leading-snug ${
              f.included ? "text-slate-700" : "text-slate-500 line-through"
            }`}
          >
            {f.included ? (
              <Check className="w-4 h-4 mt-0.5 shrink-0 text-blue-600" />
            ) : (
              <Minus className="w-4 h-4 mt-0.5 shrink-0 text-slate-300" />
            )}
            <span
              className={
                f.highlight && f.included
                  ? "bg-blue-50 text-blue-800 font-semibold px-2 py-0.5 -my-0.5 rounded-md"
                  : ""
              }
            >
              {f.text}
            </span>
          </li>
        ))}
      </ul>

      <div className="px-6 pb-6 pt-4 border-t border-slate-100 bg-slate-50">
        <p className="text-center text-2xl font-extrabold text-slate-900">
          প্রাইস :আলোচনা সাপেক্ষে
        </p>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-4 flex items-center justify-center gap-2 w-full rounded-xl py-3 font-bold text-white transition ${
            plan.featured
              ? "bg-[#1E3A8A] hover:bg-[#1E40AF]"
              : "bg-slate-900 hover:bg-slate-700"
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          এই প্যাকেজ নিন
        </a>
      </div>
    </article>
  );
}

/* ───────────── Main page ───────────── */

export default function DevelopmentContent({
  whatsapp,
  phone,
  phoneDisplay,
}: {
  whatsapp: string;
  phone: string;
  phoneDisplay: string;
}) {
  const [tab, setTab] = useState<TabKey>("landing");
  const tabLabel = TABS.find((t) => t.key === tab)!.label;

  return (
    <div className="font-[family-name:var(--font-hind-siliguri)] min-h-screen bg-[#0F172A] text-slate-100">
      {/* ── header ── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F172A]/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="leading-tight min-w-0">
            <p className="text-sm sm:text-base font-bold text-white truncate">
              Kamol Kumar Mahato
            </p>
            <p className="font-mono text-[11px] text-blue-400">
              {"<Web Developer />"}
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* BN | EN */}
            <div className="flex items-center rounded-lg border border-white/15 overflow-hidden text-xs font-bold">
              <span className="px-2.5 py-1.5 bg-white/15 text-white">BN</span>
              <a
                href="/en/development"
                className="px-2.5 py-1.5 text-slate-300 hover:bg-white/10 transition"
              >
                EN
              </a>
            </div>
            {/* Facebook */}
            <a
              href="https://www.facebook.com/komolmahato67"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Facebook"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white transition"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z" />
              </svg>
            </a>
            {/* GitHub */}
            <a
              href="https://github.com/Kamol-Mahato"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/15 text-slate-300 hover:bg-white/10 hover:text-white transition"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.477 2 12c0 4.42 2.865 8.17 6.839 9.49.5.092.682-.217.682-.482 0-.237-.008-.866-.013-1.7-2.782.603-3.369-1.34-3.369-1.34-.454-1.156-1.11-1.463-1.11-1.463-.908-.62.069-.608.069-.608 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.831.092-.646.35-1.086.636-1.336-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0112 6.836c.85.004 1.705.114 2.504.336 1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.167 22 16.418 22 12c0-5.523-4.477-10-10-10z" />
              </svg>
            </a>
            {/* WhatsApp */}
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-sm font-bold bg-blue-700 hover:bg-blue-600 text-white transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
          </div>
        </div>
      </header>

      <main>
      <LiveDemoHero whatsapp={whatsapp} />

      {/* ── Tech + Proof ── */}
      <section className="max-w-5xl mx-auto px-4 py-10 md:py-12">
        <Reveal>
          <p className="text-center font-mono text-xs text-slate-400 mb-4">
            // tech stack & live proof
          </p>
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {TECH.map((t) => (
              <span
                key={t}
                className="px-3 py-1.5 rounded-full text-xs font-bold bg-slate-800 border border-slate-600 text-slate-200 transition hover:border-blue-500/50 hover:text-white"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {PROOF.map(({ icon: Icon, text }) => (
              <div
                key={text}
                className="flex items-center gap-2.5 rounded-xl bg-slate-800/60 border border-slate-700/70 px-3.5 py-3 transition hover:border-blue-500/40"
              >
                <Icon className="w-4 h-4 shrink-0 text-blue-400" />
                <span className="text-[13px] leading-snug text-slate-200">{text}</span>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-slate-400">
            এই সাইটটাই আমি নিজে বানিয়েছি —{" "}
            <a
              href="https://farmerkamol.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 font-semibold underline-offset-2 hover:underline"
            >
              farmerkamol.com
            </a>
          </p>
        </Reveal>
      </section>

      {/* ── browser mockup (proof) ── */}
      <section id="top" className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.08) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage:
              "radial-gradient(ellipse at top, black 30%, transparent 75%)",
            WebkitMaskImage:
              "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          }}
        />
        <div className="relative max-w-5xl mx-auto px-4 pb-14 md:pb-20">
          <div className="relative max-w-4xl mx-auto">
            <div
              aria-hidden
              className="absolute -inset-4 rounded-3xl blur-2xl opacity-40"
              style={{
                background:
                  "linear-gradient(135deg, rgba(59,130,246,0.25), rgba(14,165,233,0.1))",
              }}
            />
            <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-800 shadow-2xl">
              <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-800 border-b border-slate-700">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400/80" />
                  <span className="w-2.5 h-2.5 rounded-full bg-green-400/80" />
                </div>
                <div className="flex-1 mx-auto max-w-xs flex items-center justify-center gap-1.5 rounded-md bg-slate-900 px-3 py-1 text-xs text-slate-400 font-mono">
                  <Lock className="w-3 h-3" />
                  farmerkamol.com
                </div>
              </div>
              <Image
                src="/uploads/og-image-v2.jpg"
                alt="farmerkamol.com সাইটের হোমপেজ"
                width={1200}
                height={630}
                priority
                unoptimized
                sizes="(min-width: 1024px) 896px, 100vw"
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── packages ── */}
      <section
        id="packages"
        className="scroll-mt-16 bg-slate-950 border-y border-white/5 py-14 md:py-20"
      >
        <div className="max-w-5xl mx-auto px-4">
          <div
            role="tablist"
            aria-label="প্যাকেজের ধরন"
            className="mx-auto w-fit flex gap-1 bg-slate-800 border border-slate-700 rounded-xl p-1"
          >
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`px-4 md:px-6 py-2.5 rounded-lg text-sm md:text-base font-bold transition ${
                  tab === t.key
                    ? "bg-blue-700 text-white shadow"
                    : "text-slate-300 hover:bg-white/5"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            className={`mt-10 grid gap-6 md:gap-8 items-stretch mx-auto ${
              PLANS[tab].length > 1 ? "md:grid-cols-2 max-w-4xl" : "max-w-md"
            }`}
          >
            {PLANS[tab].map((plan) => (
              <PlanCard
                key={`${tab}-${plan.name}`}
                plan={plan}
                tabLabel={tabLabel}
                whatsapp={whatsapp}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── what you get ── */}
      <section className="py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              যা পাচ্ছেন প্রতিটা প্যাকেজে
            </h2>
          </Reveal>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 80} className="h-full">
                <div className="group h-full bg-slate-800/50 rounded-2xl p-6 border border-slate-700/70 transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/50">
                  <div className="w-11 h-11 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center mb-4 group-hover:bg-blue-700 group-hover:text-white transition">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white text-lg">{title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                    {text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── why me ── */}
      <section className="bg-slate-950 border-y border-white/5 py-14 md:py-20">
        <div className="max-w-6xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              কেন আমাকে বেছে নেবেন
            </h2>
          </Reveal>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHY_ME.map(({ icon: Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 70} className="h-full">
                <div className="h-full rounded-2xl p-6 border border-slate-700/70 bg-slate-800/40 transition hover:border-blue-500/40">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── how it works ── */}
      <section className="py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              কাজ হয় যেভাবে
            </h2>
          </Reveal>
          <div className="relative mt-10 space-y-8">
            <div
              aria-hidden
              className="absolute left-5 top-2 bottom-2 w-px bg-slate-700"
            />
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 60}>
                <div className="relative flex gap-4 items-start">
                  <div className="relative shrink-0 w-10 h-10 rounded-lg bg-[#0F172A] border border-blue-500/50 text-blue-300 font-mono font-bold flex items-center justify-center">
                    {stepNo(i)}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg">{s.title}</h3>
                    <p className="mt-1 text-slate-400">{s.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── testimonial placeholder ── */}
      <section className="bg-slate-950 border-y border-white/5 py-14 md:py-16">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <Reveal>
            <div className="inline-flex items-center gap-1 text-amber-400 mb-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className="w-4 h-4 fill-current" />
              ))}
            </div>
            <blockquote className="text-lg md:text-xl text-slate-200 leading-relaxed italic">
              “ক্লায়েন্ট রিভিউ শীঘ্রই যোগ করা হবে। আপনিও চাইলে আপনার অভিজ্ঞতা শেয়ার করতে পারেন।”
            </blockquote>
            <p className="mt-4 text-sm text-slate-400 font-mono">— placeholder</p>
          </Reveal>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              সাধারণ প্রশ্ন
            </h2>
          </Reveal>
          <div className="mt-8 space-y-3">
            {FAQS.map((faq, i) => (
              <Reveal key={faq.q} delay={i * 50}>
                <details className="group bg-slate-800/50 rounded-xl border border-slate-700/70 open:border-blue-500/40">
                  <summary className="cursor-pointer list-none flex items-center justify-between gap-3 px-5 py-4 font-semibold text-slate-100">
                    {faq.q}
                    <span className="text-blue-400 group-open:rotate-45 transition text-xl leading-none">
                      +
                    </span>
                  </summary>
                  <p className="px-5 pb-4 text-slate-400 leading-relaxed">
                    {faq.a}
                  </p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="bg-gradient-to-br from-[#0B1B3F] via-[#10265A] to-[#0F172A] border-y border-blue-500/20 text-white py-14 md:py-16">
        <Reveal className="max-w-2xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold">
            আপনার ব্যবসার জন্য কোন প্যাকেজ ঠিক হবে?
          </h2>
          <p className="mt-3 text-slate-300">
            কথা বলুন, আপনার প্রয়োজন শুনে সঠিক প্যাকেজটা বেছে দেওয়া হবে।
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-blue-50 text-slate-900 font-bold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <MessageCircle className="w-5 h-5" />
              WhatsApp-এ কথা বলুন
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href={`tel:${phone}`}
              className="inline-flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 border border-white/20 font-bold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <Phone className="w-5 h-5" />
              {phoneDisplay}
            </a>
          </div>
        </Reveal>
      </section>

      {/* ── footer ── */}
      </main>

      <footer className="bg-slate-950 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-400">
          <p>
            © {digits(new Date().getFullYear())} Kamol Kumar Mahato. সর্বস্বত্ব
            সংরক্ষিত।
          </p>
          <div className="flex items-center gap-4">
            <a
              href="https://github.com/Kamol-Mahato"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition"
            >
              GitHub
            </a>
            <a href="/" className="font-semibold text-slate-300 hover:text-white transition">
              ← Farmer Kamol
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
