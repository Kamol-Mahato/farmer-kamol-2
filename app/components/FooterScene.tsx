"use client";

import { useSyncExternalStore } from "react";

// দর্শকের ফোনের সময় অনুযায়ী দৃশ্য। পরীক্ষার জন্য ঠিকানার শেষে ?sky=night দেওয়া যায়
// "night|9:05" আকারে দৃশ্য আর সময় একসাথে, তাই মিনিট বদলালেই আপডেট হয়
function getSnapshot() {
  const d = new Date();
  return getPhase() + "|" + (d.getHours() % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0");
}

function getPhase() {
  const test = new URLSearchParams(window.location.search).get("sky");
  if (test === "morning" || test === "day" || test === "evening" || test === "night") return test;
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes();
  if (m >= 330 && m < 600) return "morning";
  if (m >= 600 && m < 990) return "day";
  if (m >= 990 && m < 1110) return "evening";
  return "night";
}

function subscribe(update: () => void) {
  const id = setInterval(update, 1000);
  return () => clearInterval(id);
}

const scenes = {
  morning: { sky: "linear-gradient(#fbcfe8, #fef3c7)", orb: "#fbbf24", y: 50, ink: "#14532d", land: "#22c55e", bn: "শুভ সকাল", en: "Good Morning" },
  day: { sky: "linear-gradient(#7dd3fc, #e0f2fe)", orb: "#facc15", y: 26, ink: "#14532d", land: "#22c55e", bn: "শুভ দিন", en: "Good Day" },
  evening: { sky: "linear-gradient(#7c3aed, #fb923c)", orb: "#f97316", y: 58, ink: "#ffffff", land: "#15803d", bn: "শুভ সন্ধ্যা", en: "Good Evening" },
  night: { sky: "linear-gradient(#0f172a, #1e3a5f)", orb: "#fef9c3", y: 26, ink: "#fef9c3", land: "#14532d", bn: "শুভ রাত্রি", en: "Good Night" },
} as const;

const css = [
  ".fs-orb{animation:fs-glow 4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}",
  ".fs-cloud{animation:fs-drift 16s ease-in-out infinite alternate}",
  ".fs-bird{animation:fs-fly 12s linear infinite}",
  ".fs-tree{animation:fs-sway 5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom center}",
  ".fs-blink{animation:fs-blink 2.4s ease-in-out infinite}",
  "@keyframes fs-glow{50%{transform:scale(1.1)}}",
  "@keyframes fs-drift{to{transform:translateX(50px)}}",
  "@keyframes fs-fly{from{transform:translateX(-60px)}to{transform:translateX(420px)}}",
  "@keyframes fs-sway{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}",
  "@keyframes fs-blink{50%{opacity:.15}}",
  "@media (prefers-reduced-motion:reduce){.fs *{animation:none!important}}",
].join("");

export default function FooterScene({ isEn }: { isEn: boolean }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => null);

  // সার্ভারে সময় জানা নেই, তাই আগে শুধু জায়গা রাখা হয়
  if (!snapshot) return <div className="h-40 md:hidden" />;

  const [phase, clock] = snapshot.split("|") as [keyof typeof scenes, string];
  const time = isEn ? clock : clock.replace(/\d/g, (n) => "০১২৩৪৫৬৭৮৯"[Number(n)]);
  const c = scenes[phase];
  const night = phase === "night";

  return (
    // pb-16 = নিচের মেনু বারের জায়গা, যেন দৃশ্য ঢাকা না পড়ে
    <div className="fs md:hidden mt-1 pb-16" style={{ background: c.land }} aria-hidden="true">
      <style>{css}</style>
      <div className="relative h-24 overflow-hidden" style={{ background: c.sky }}>
        <span className="absolute left-3 top-2 text-sm font-bold" style={{ color: c.ink }}>
          {isEn ? c.en : c.bn} · {time}
        </span>
        <svg viewBox="0 0 360 96" width="100%" height="100%" style={{ overflow: "visible" }}>
          {/* সূর্য / চাঁদ */}
          <circle className="fs-orb" cx="225" cy={c.y} r="13" fill={c.orb} />
          {night && <circle cx="231" cy={c.y - 4} r="11" fill="#14233f" />}

          {night ? (
            [[30, 42], [120, 22], [165, 44], [195, 16], [265, 38], [310, 18], [340, 46]].map(([x, y], i) => (
              <circle key={i} className="fs-blink" style={{ animationDelay: i * 0.35 + "s" }} cx={x} cy={y} r="1.4" fill="#fff" />
            ))
          ) : (
            <>
              <g className="fs-cloud" fill="#fff" opacity=".8">
                <ellipse cx="140" cy="30" rx="18" ry="7" />
                <ellipse cx="150" cy="25" rx="11" ry="8" />
              </g>
              <path className="fs-bird" d="M0 44q5-6 10 0q5-6 10 0M22 36q4-5 8 0q4-5 8 0" fill="none" stroke="#334155" strokeWidth="1.5" />
            </>
          )}

          {/* মাঠ (চওড়া পর্দাতেও দুই পাশ ভরা থাকবে) */}
          <path d="M-400 76H0Q90 66 180 76T360 76H760V97H-400Z" fill={c.land} />

          {/* গাছ */}
          <g className="fs-tree">
            <rect x="35" y="58" width="5" height="22" fill="#78350f" />
            <circle cx="37" cy="52" r="15" fill="#166534" />
          </g>
          <g className="fs-tree" style={{ animationDelay: "1s" }}>
            <rect x="138" y="62" width="4" height="17" fill="#78350f" />
            <circle cx="140" cy="57" r="11" fill="#166534" />
          </g>

          {/* কুঁড়েঘর */}
          <rect x="68" y="60" width="42" height="24" fill="#d6a46a" />
          <path d="M60 62L89 42L118 62Z" fill="#a16207" />
          <rect x="84" y="68" width="10" height="16" fill="#78350f" />
          <rect x="72" y="66" width="8" height="8" fill={night || phase === "evening" ? "#fde047" : "#78350f"} />

          {/* জোনাকি */}
          {night &&
            [[125, 70], [175, 64], [205, 82], [52, 74]].map(([x, y], i) => (
              <circle key={i} className="fs-blink" style={{ animationDelay: i * 0.6 + "s" }} cx={x} cy={y} r="2" fill="#bef264" />
            ))}
        </svg>
      </div>
    </div>
  );
}
