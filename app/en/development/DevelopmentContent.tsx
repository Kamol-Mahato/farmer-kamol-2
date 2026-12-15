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
} from "lucide-react";
import Reveal from "../../invest/Reveal";

/* ───────────── ডেটা / Data (প্যাকেজ, ফিচার ও দাম এখান থেকেই বদলাবেন) ───────────── */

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
  { key: "landing", label: "Landing Page" },
  { key: "ecommerce", label: "Ecommerce Website" },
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
      { text: "Mobile-first responsive landing page", included: true },
      {
        text: "Professional design (in your brand colors)",
        included: true,
        highlight: true,
      },
      { text: "Clear call-to-action & order form", included: true },
      { text: "Delivery charge setup", included: true },
      { text: "Facebook Pixel & GTM setup (free)", included: true },
    ],
    [
      { text: "Conversion optimization", highlight: true },
      { text: "Auto courier integration" },
      { text: "Fake customer & IP block" },
    ],
    {
      name: "Professional Package",
      tagline: "Best start for new & small businesses",
      badge: "For startups",
      price: 2000,
    },
    {
      name: "Premium Package",
      tagline: "Everything in Professional, plus more",
      badge: "Most popular",
      price: 3000,
    },
  ),
  ecommerce: buildPlans(
    [
      {
        text: "Full ecommerce website (shop, cart, checkout)",
        included: true,
        highlight: true,
      },
      {
        text: "Admin dashboard: products, orders & customer management",
        included: true,
      },
      {
        text: "Order status tracking & customer track page",
        included: true,
      },
      { text: "Cash on delivery & delivery charge setup", included: true },
      { text: "Mobile-first design & SEO-friendly structure", included: true },
      {
        text: "Facebook Pixel, GTM & Google Analytics setup",
        included: true,
      },
    ],
    [
      { text: "Online payment gateway (bKash, Nagad, card)", highlight: true },
      { text: "Auto courier integration", highlight: true },
      { text: "Live chat & push notifications" },
      { text: "Coupons, invoices & order CSV export" },
      { text: "Bilingual site (Bangla & English)" },
      { text: "Agent accounts & role-based access" },
    ],
    {
      name: "Professional Ecommerce",
      tagline: "For small to mid-size online shops",
      badge: "To start a business",
      price: 30000,
    },
    {
      name: "Premium Ecommerce",
      tagline: "Everything in Professional, plus more",
      badge: "Most popular",
      price: 40000,
    },
  ),
};

const WHY = [
  {
    icon: Smartphone,
    title: "Mobile-first design",
    text: "Most of your buyers come from mobile. Every page is designed mobile-first.",
  },
  {
    icon: Zap,
    title: "Light & fast loading",
    text: "Heavy scripts and unnecessary animations are removed so buyers don’t wait.",
  },
  {
    icon: LayoutDashboard,
    title: "Easy management",
    text: "A clean admin panel to manage orders, products and customers from one place.",
  },
  {
    icon: BarChart3,
    title: "Marketing-ready",
    text: "Pixel, GTM and Analytics are set up so ad performance can be measured accurately.",
  },
];

const STEPS = [
  {
    title: "Contact & package selection",
    text: "We listen to your business needs and choose the right package.",
  },
  {
    title: "Design & content",
    text: "Design is prepared according to your brand colors and products.",
  },
  {
    title: "Development & testing",
    text: "Everything is checked on mobile and desktop, and the order flow is tested.",
  },
  {
    title: "Go live & handover",
    text: "The site is launched and you are guided on how to use the admin panel.",
  },
];

const FAQS = [
  {
    q: "What is the difference between a landing page and an ecommerce website?",
    a: "A landing page is a one-page (or few-page) site for selling one or a few products, with a direct order form. An ecommerce website has many products, cart, checkout, customer accounts and a full admin panel.",
  },
  {
    q: "Which one is right for me?",
    a: "If you sell one or two products or run a single offer, a landing page is enough. If you want to sell many products regularly, take an ecommerce website. If you are unsure, contact us — we will advise after hearing about your business.",
  },
  {
    q: "Are domain and hosting included in the package price?",
    a: "The package price is for development. Domain and hosting costs are separate and will be explained when you contact us.",
  },
  {
    q: "How do I take a package?",
    a: "Click the button under any package to talk on WhatsApp. You can also call us.",
  },
];

/* ───────────── Helpers ───────────── */

const digits = (s: string | number) => String(s);

const stepNo = (i: number) => digits(String(i + 1).padStart(2, "0"));

const TECH = ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "Supabase"];

const PROOF = [
  { icon: Globe, text: "Bilingual site (Bangla & English)" },
  { icon: CreditCard, text: "Online payment gateway" },
  { icon: Truck, text: "Auto courier integration" },
  { icon: MessageCircle, text: "Live chat & push notifications" },
];

/* ───────────── Plan card ───────────── */

function PlanCard({
  plan,
  tabLabel,
  whatsapp,
}: {
  plan: Plan;
  tabLabel: string;
  whatsapp: string;
}) {
  const message = `Assalamu Alaikum, I want to know about "${tabLabel} — ${plan.name}".`;
  const waHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`;

  return (
    <article
      className={`relative flex flex-col h-full rounded-2xl overflow-hidden bg-white text-slate-800 animate-fadeIn transition-all duration-300 hover:-translate-y-1 ${
        plan.featured
          ? "ring-2 ring-blue-500/70 shadow-[0_0_44px_-14px_rgba(59,130,246,0.3)]"
          : "ring-1 ring-slate-700 shadow-xl"
      }`}
    >
      {/* header */}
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

      {/* features */}
      <ul className="flex-1 px-6 py-6 space-y-3">
        {plan.features.map((f) => (
          <li
            key={f.text}
            className={`flex items-start gap-2.5 text-[15px] leading-snug ${
              f.included ? "text-slate-700" : "text-slate-400 line-through"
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

      {/* price & button */}
      <div className="px-6 pb-6 pt-4 border-t border-slate-100 bg-slate-50">
        <p className="text-center text-2xl font-extrabold text-slate-900">
          Price: negotiable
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
          Take this package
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
    <div className="min-h-screen bg-[#0F172A] text-slate-100">
      {/* ── own header (no Farmer Kamol navbar) ── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0F172A]/85 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="leading-tight">
            <p className="text-sm sm:text-base font-bold text-white">
              Kamol Kumar Mahato
            </p>
            <p className="font-mono text-[11px] text-blue-400">
              {"<Web Developer />"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/development"
              className="px-3 py-1.5 rounded-lg text-xs font-bold border border-white/15 text-slate-300 hover:bg-white/10 transition"
            >
              বাংলা
            </a>
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg text-sm font-bold bg-blue-700 hover:bg-blue-600 text-white transition"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp
            </a>
          </div>
        </div>
      </header>

      {/* ── hero ── */}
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
        <div
          aria-hidden
          className="absolute -top-40 left-1/2 -translate-x-1/2 w-[640px] h-[640px] rounded-full pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, rgba(59,130,246,0.12), transparent 65%)",
          }}
        />

        <div className="relative max-w-5xl mx-auto px-4 pt-14 pb-14 md:pt-20 md:pb-20">
          <div className="text-center max-w-3xl mx-auto animate-fadeIn">
            <span className="inline-block font-mono text-xs font-bold tracking-wide text-blue-300 bg-blue-500/10 border border-blue-500/30 px-4 py-1.5 rounded-full">
              // Web Development Service
            </span>
            <h1 className="mt-5 text-3xl md:text-5xl font-bold leading-tight text-white">
              Professional{" "}
              <span className="text-blue-400">landing page &amp; ecommerce</span>{" "}
              websites for your business
            </h1>
            <p className="mt-4 text-slate-300 text-base md:text-lg leading-relaxed">
              From design to order management — fast, reliable and easy-to-use solutions. See proof of my work at{" "}
              <a
                href="/en"
                className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:text-blue-300 underline underline-offset-4"
              >
                farmerkamol.com
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              , built and managed entirely by hand.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {TECH.map((t) => (
                <span
                  key={t}
                  className="font-mono text-xs text-slate-300 bg-slate-800 border border-slate-700 px-3 py-1 rounded-md"
                >
                  {t}
                </span>
              ))}
            </div>

            <a
              href="#packages"
              className="mt-8 inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-600 text-white font-bold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              View packages
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* browser mockup */}
          <div className="relative mt-14 max-w-4xl mx-auto">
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
                alt="farmerkamol.com homepage"
                width={1200}
                height={630}
                priority
                unoptimized
                sizes="(min-width: 1024px) 896px, 100vw"
                className="w-full h-auto block"
              />
            </div>
          </div>

          {/* proof strip */}
          <div className="mt-12 max-w-4xl mx-auto">
            <p className="text-center font-mono text-xs text-slate-400">
              // Running live on farmerkamol.com
            </p>
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              {PROOF.map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-2.5 rounded-xl bg-slate-800/60 border border-slate-700/70 px-3.5 py-3"
                >
                  <Icon className="w-4 h-4 shrink-0 text-blue-400" />
                  <span className="text-[13px] leading-snug text-slate-200">
                    {text}
                  </span>
                </div>
              ))}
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
            aria-label="Package type"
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
              What you get in every package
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

      {/* ── how it works ── */}
      <section className="bg-slate-950 border-y border-white/5 py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              How the work is done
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

      {/* ── FAQ ── */}
      <section className="py-14 md:py-20">
        <div className="max-w-3xl mx-auto px-4">
          <Reveal className="text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-white">
              Frequently asked questions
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
          <h2 className="text-2xl md:text-3xl font-bold">Which package is right for your business?</h2>
          <p className="mt-3 text-slate-300">Talk to us — we will recommend the right package after hearing your needs.</p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={`https://wa.me/${whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white hover:bg-blue-50 text-slate-900 font-bold px-6 py-3 rounded-xl transition-all duration-200 hover:-translate-y-0.5"
            >
              <MessageCircle className="w-5 h-5" />
              Talk on WhatsApp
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

      {/* ── own footer ── */}
      <footer className="bg-slate-950 border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-slate-400">
          <p>
            © {digits(new Date().getFullYear())} Kamol Kumar Mahato. All rights reserved.
          </p>
          <a
            href="/en"
            className="font-semibold text-slate-300 hover:text-white transition"
          >
            ← Farmer Kamol
          </a>
        </div>
      </footer>
    </div>
  );
}