"use client";

import { useSyncExternalStore } from "react";

// দর্শকের ফোনের সময় অনুযায়ী দৃশ্য। পরীক্ষার জন্য ঠিকানার শেষে ?sky=night দেওয়া যায়
// "দৃশ্য|সম্ভাষণ|সময়" একসাথে, তাই মিনিট বদলালেই আপডেট হয়
// পরীক্ষার জন্য ?sky=night (দৃশ্য) বা ?hour=13 (ঘণ্টা) দেওয়া যায়
function getNow() {
  const d = new Date();
  const h = new URLSearchParams(window.location.search).get("hour");
  if (h && Number(h) >= 0 && Number(h) < 24) d.setHours(Number(h));
  return d;
}

function getSnapshot() {
  const d = getNow();
  const clock = (d.getHours() % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0");
  return getPhase(d) + "|" + getSlot(d.getHours()) + "|" + clock;
}

function getPhase(d: Date) {
  const test = new URLSearchParams(window.location.search).get("sky");
  if (test === "morning" || test === "day" || test === "evening" || test === "night") return test;
  const m = d.getHours() * 60 + d.getMinutes();
  if (m >= 330 && m < 600) return "morning";
  if (m >= 600 && m < 990) return "day";
  if (m >= 990 && m < 1110) return "evening";
  return "night";
}

// সম্ভাষণের ৬টি সময়
function getSlot(hour: number) {
  if (hour >= 4 && hour < 6) return "dawn";
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 15) return "noon";
  if (hour >= 15 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 21) return "evening";
  return "night";
}

const greetings = {
  dawn: { bn: "ভোরের শুভেচ্ছা", en: "Good Morning", bnMsg: "দিনের শুরুটা সুন্দর হোক", enMsg: "Wishing you a wonderful start to your day" },
  morning: { bn: "শুভ সকাল", en: "Good Morning", bnMsg: "আপনার দিনটি ভালো কাটুক", enMsg: "Have a great day ahead" },
  noon: { bn: "শুভ মধ্যাহ্ন", en: "Good Afternoon", bnMsg: "আশা করি আপনার দিনটি ভালো কাটছে", enMsg: "Hope your day is going well" },
  afternoon: { bn: "শুভ অপরাহ্ণ", en: "Good Afternoon", bnMsg: "আশা করি আপনার দিনটি ভালো কাটছে", enMsg: "Hope you're having a great afternoon" },
  evening: { bn: "শুভ সন্ধ্যা", en: "Good Evening", bnMsg: "আশা করি আপনার দিনটি ভালো কেটেছে", enMsg: "Hope you had a wonderful day" },
  night: { bn: "শুভ রাত্রি", en: "Good Night", bnMsg: "সুন্দর হোক আগামীর সকাল", enMsg: "Good night, wishing you a bright morning ahead" },
} as const;

function subscribe(update: () => void) {
  const id = setInterval(update, 1000);
  return () => clearInterval(id);
}

const scenes = {
  morning: { sky: "linear-gradient(#fbcfe8, #fef3c7)", orb: "#fbbf24", y: 50, land: "#22c55e" },
  day: { sky: "linear-gradient(#7dd3fc, #e0f2fe)", orb: "#facc15", y: 26, land: "#22c55e" },
  evening: { sky: "linear-gradient(#7c3aed, #fb923c)", orb: "#f97316", y: 58, land: "#15803d" },
  night: { sky: "linear-gradient(#0f172a, #1e3a5f)", orb: "#fef9c3", y: 26, land: "#14532d" },
} as const;

const css = [
  ".fs-orb{animation:fs-glow 4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}",
  ".fs-cloud{animation:fs-drift 16s ease-in-out infinite alternate}",
  ".fs-bird{animation:fs-fly 12s linear infinite}",
  ".fs-gust{animation:fs-gust 6s ease-in-out infinite;transform-box:fill-box;transform-origin:bottom center}",
  ".fs-leaf{animation:fs-rustle 1.6s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom center}",
  ".fs-frond{animation:fs-frond 2.8s ease-in-out infinite alternate}",
  ".fs-grass{animation:fs-grass 1.8s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:bottom center}",
  ".fs-fall{animation:fs-fall 6s linear infinite;opacity:0}",
  ".fs-graze{animation:fs-graze 5s ease-in-out infinite}",
  ".fs-peck{animation:fs-peck 2.2s ease-in-out infinite}",
  ".fs-waddle{animation:fs-waddle 6s ease-in-out infinite alternate}",
  ".fs-tail{animation:fs-grass 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:top center}",
  "@keyframes fs-graze{0%,35%,100%{transform:rotate(0deg)}55%,80%{transform:rotate(28deg)}}",
  "@keyframes fs-peck{0%,50%,70%,100%{transform:rotate(0deg)}60%,80%{transform:rotate(38deg)}}",
  "@keyframes fs-waddle{to{transform:translateX(12px)}}",
  ".fs-hen-front{transform:translate(132px,90px);animation:fs-walk 14s linear infinite,fs-front 14s linear infinite}",
  ".fs-hen-back{opacity:0;animation:fs-walk 14s linear infinite,fs-back 14s linear infinite}",
  "@keyframes fs-walk{0%{transform:translate(132px,90px)}18%,24%{transform:translate(96px,90px)}42%{transform:translate(62px,90px)}50%{transform:translate(62px,78px)}88%,92%{transform:translate(132px,78px)}100%{transform:translate(132px,90px)}}",
  "@keyframes fs-front{0%,46%{opacity:1}46.1%,96%{opacity:0}96.1%,100%{opacity:1}}",
  "@keyframes fs-back{0%,46%{opacity:0}46.1%,96%{opacity:1}96.1%,100%{opacity:0}}",
  ".fs-cow{animation:fs-cow 20s linear infinite}",
  ".fs-cow-face{animation:fs-cow-face 20s linear infinite}",
  "@keyframes fs-cow{0%{transform:translateX(0)}35%,60%{transform:translateX(60px)}90%,100%{transform:translateX(0)}}",
  "@keyframes fs-cow-face{0%,48%{transform:translateX(0) scaleX(1)}48.1%,96%{transform:translateX(38px) scaleX(-1)}96.1%,100%{transform:translateX(0) scaleX(1)}}",
  ".fs-blink{animation:fs-blink 2.4s ease-in-out infinite}",
  ".fs-msg{display:block;background:linear-gradient(90deg,#fff 40%,#fde047 50%,#fff 60%);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:fs-shine 4s linear infinite}",
  "@keyframes fs-shine{from{background-position:100% 0}to{background-position:0 0}}",
  "@keyframes fs-gust{0%,100%{transform:rotate(-1deg)}20%{transform:rotate(4deg)}32%{transform:rotate(1deg)}46%{transform:rotate(6deg)}68%{transform:rotate(0deg)}}",
  "@keyframes fs-rustle{from{transform:translateX(-1px) rotate(-3deg)}to{transform:translateX(1.5px) rotate(4deg)}}",
  "@keyframes fs-frond{from{transform:rotate(-4deg)}to{transform:rotate(7deg)}}",
  "@keyframes fs-grass{from{transform:skewX(4deg)}to{transform:skewX(-16deg)}}",
  "@keyframes fs-fall{0%{transform:translate(0,0) rotate(0deg);opacity:0}10%{opacity:1}55%{transform:translate(45px,8px) rotate(200deg)}100%{transform:translate(100px,28px) rotate(420deg);opacity:0}}",
  "@keyframes fs-glow{50%{transform:scale(1.1)}}",
  "@keyframes fs-drift{to{transform:translateX(50px)}}",
  "@keyframes fs-fly{from{transform:translateX(-60px)}to{transform:translateX(420px)}}",
  "@keyframes fs-blink{50%{opacity:.15}}",
  ".fs-home{animation:fs-home 15s linear infinite}",
  "@keyframes fs-home{0%{transform:translate(0,0);opacity:0}4%{transform:translate(0,0);opacity:1}62%{transform:translate(var(--dx),var(--dy));opacity:1}66%,100%{transform:translate(var(--dx),var(--dy));opacity:0}}",
  ".fs-hen-in{transform:translate(132px,90px);animation:fs-hen-in 14s linear infinite}",
  "@keyframes fs-hen-in{0%{transform:translate(132px,90px);opacity:0}4%{opacity:1}50%{transform:translate(96px,90px)}62%{transform:translate(89px,78px);opacity:1}66%,100%{transform:translate(89px,78px);opacity:0}}",
  ".fs-smoke{animation:fs-smoke 4.5s ease-out infinite;opacity:0}",
  "@keyframes fs-smoke{0%{transform:translate(0,0) scale(.5);opacity:0}20%{opacity:.75}100%{transform:translate(14px,-26px) scale(2);opacity:0}}",
  "@media (prefers-reduced-motion:reduce){.fs *{animation:none!important}}",
].join("");

const hens = [
  { color: "#dc2626", delay: 0 },
  { color: "#f59e0b", delay: -6 },
];

// একটি মুরগি (ডান দিকে মুখ করা)
function Hen({ color }: { color: string }) {
  return (
    <>
      <path d="M-2 2V6M2 2V6" stroke="#facc15" strokeWidth="1.2" />
      <path d="M-8-5L-3-2H2Q6 4-1 4Q-7 3-8-5Z" fill={color} />
      <g transform="translate(2 -1)">
        <g className="fs-peck">
          <circle cx="2" cy="-3" r="3" fill={color} />
          <path d="M1-6L3-8L4-5Z" fill="#ef4444" />
          <path d="M4.5-4L8-2.5L4.5-1.5Z" fill="#facc15" />
        </g>
      </g>
    </>
  );
}

export default function FooterScene({ isEn }: { isEn: boolean }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => null);

  // সার্ভারে সময় জানা নেই, তাই আগে শুধু জায়গা রাখা হয়
  if (!snapshot) return <div className="h-[11.75rem] md:hidden" />;

  const [phase, slot, clock] = snapshot.split("|") as [keyof typeof scenes, keyof typeof greetings, string];
  const g = greetings[slot];
  const time = isEn ? clock : clock.replace(/\d/g, (n) => "০১২৩৪৫৬৭৮৯"[Number(n)]);
  const c = scenes[phase];
  const night = phase === "night";
  const goHome = (dx: number, dy: number) =>
    phase === "evening"
      ? { className: "fs-home", style: { "--dx": dx + "px", "--dy": dy + "px" } as React.CSSProperties }
      : {};

  return (
    // pb-16 = নিচের মেনু বারের জায়গা, যেন দৃশ্য ঢাকা না পড়ে
    <div className="fs md:hidden mt-1 pb-16" style={{ background: c.land }} aria-hidden="true">
      <style>{css}</style>
      <div className="relative h-[7.5rem] overflow-hidden" style={{ background: c.sky }}>
        {/* বাঁয়ে সম্ভাষণ ও সময়, ডানে বার্তা; লেখা স্থির, শুধু আলোর ঝিলিক */}
        <div className="absolute inset-x-0 top-0 z-10 flex h-9 items-center gap-2 px-3 text-sm text-white" style={{ background: "rgba(15,23,42,.5)" }}>
          <span className="shrink-0 font-bold">{isEn ? g.en : g.bn} · {time}</span>
          <span className="shrink-0 opacity-50">|</span>
          <span className="fs-msg min-w-0 flex-1 text-xs leading-4">{isEn ? g.enMsg : g.bnMsg}</span>
        </div>
        <svg viewBox="0 -24 360 120" width="100%" height="100%" style={{ overflow: "visible" }}>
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
              <g className="fs-cloud" style={{ animationDelay: "-9s" }} fill="#fff" opacity=".65">
                <ellipse cx="262" cy="24" rx="17" ry="6" />
                <ellipse cx="255" cy="20" rx="10" ry="7" />
              </g>
              <path className="fs-bird" style={{ animationDelay: "-5s" }} d="M10 24q4-5 8 0q4-5 8 0M32 31q3-4 6 0q3-4 6 0M0 34q3-4 6 0q3-4 6 0" fill="none" stroke="#334155" strokeWidth="1.3" />
              <path className="fs-bird" d="M0 44q5-6 10 0q5-6 10 0M22 36q4-5 8 0q4-5 8 0" fill="none" stroke="#334155" strokeWidth="1.5" />
            </>
          )}

          {/* মাঠ (চওড়া পর্দাতেও দুই পাশ ভরা থাকবে) */}
          <path d="M-400 76H0Q90 66 180 76T360 76H760V97H-400Z" fill={c.land} />

          {/* গাছ: কাণ্ড স্থির, পাতার থোকা বাতাসে দোলে */}
          {[{ x: 37, y: 52, r: 1, delay: 0 }, { x: 140, y: 57, r: 0.75, delay: 0.7 }].map((t) => (
            <g key={t.x} transform={`translate(${t.x} ${t.y}) scale(${t.r})`}>
              <path d="M-3 30L-1.5 4H1.5L3 30ZM0 14L-8 4M0 12L8 3" fill="#78350f" stroke="#78350f" strokeWidth="2" />
              <g className="fs-gust" style={{ animationDelay: t.delay + "s" }}>
                {[[-9, 2, 9, "#166534"], [9, 1, 9, "#15803d"], [0, -3, 12, "#166534"], [-5, -10, 8, "#15803d"], [6, -9, 8, "#16a34a"]].map(([x, y, size, color], i) => (
                  <circle key={i} className="fs-leaf" style={{ animationDelay: -(i * 0.37 + t.delay) + "s" }} cx={x} cy={y} r={size} fill={String(color)} />
                ))}
              </g>
            </g>
          ))}

          {/* কলাগাছ */}
          <g transform="translate(300 54)">
            <path d="M-3 28L-2 0H2L3 28Z" fill="#65a30d" />
            {[
              "M0 0Q-14-18-30-6Q-14-8 0 0",
              "M0 0Q-12-28-20-24Q-12-14 0 0",
              "M0 0Q-4-26 6-30Q8-14 0 0",
              "M0 0Q12-24 26-18Q12-12 0 0",
              "M0 0Q18-10 30 6Q14-4 0 0",
            ].map((d, i) => (
              <g key={d} className="fs-frond" style={{ animationDelay: -i * 0.45 + "s", transformOrigin: "0 0" }}>
                <path d={d} fill={i % 2 ? "#4d7c0f" : "#3f9142"} />
              </g>
            ))}
          </g>

          {/* ঘাস */}
          {[18, 55, 122, 158, 215, 255, 280, 325, 348].map((x, i) => (
            <g key={x} className="fs-grass" style={{ animationDelay: -i * 0.21 + "s" }}>
              <path d={`M${x} 84q-1-5-4-7q5 1 5 6q0-6 2-9q1 5 0 9q2-4 5-5q-3 3-3 6Z`} fill="#166534" />
            </g>
          ))}

          {/* পুকুর */}
          <ellipse cx="28" cy="90" rx="28" ry="6" fill={night ? "#1e3a8a" : "#38bdf8"} />
          <path d="M8 91h10M38 93h12M24 87h8" stroke="#e0f2fe" strokeWidth="1" opacity=".6" />

          {/* গরু, হাঁস, মুরগি রাতে ঘরে থাকে */}
          {!night && (
            <>
          {/* গরু */}
          <g transform="translate(168 74)">
          <g className="fs-cow">
          <g className="fs-cow-face">
            <path d="M5 9V18M10 10V18M22 10V18M27 9V18" stroke="#7c2d12" strokeWidth="2.5" />
            <path className="fs-tail" d="M3 3Q-3 7-2 14" fill="none" stroke="#7c2d12" strokeWidth="1.5" />
            <rect x="2" y="0" width="28" height="12" rx="6" fill="#b45309" />
            <ellipse cx="14" cy="4" rx="6" ry="3.5" fill="#fef3c7" />
            <g transform="translate(28 4)">
              <g className="fs-graze">
                <path d="M4-6L3-10M9-6L11-10" stroke="#fef3c7" strokeWidth="1.5" />
                <path d="M-2-2L5-7L13 1Q13 5 9 5L0 5Z" fill="#b45309" />
                <circle cx="7" cy="-2" r="1" fill="#1c1917" />
              </g>
            </g>
          </g>
          </g>
          </g>

              {/* মুরগি: ঘরের পেছন দিয়ে যাওয়ার অংশ */}
              {phase !== "evening" && hens.map((h) => (
                <g key={h.color} className="fs-hen-back" style={{ animationDelay: h.delay + "s" }}>
                  <Hen color={h.color} />
                </g>
              ))}
            </>
          )}

          {/* উড়ে যাওয়া পাতা */}
          {[[46, 46, 0], [145, 52, 2.5], [308, 40, 4]].map(([x, y, delay]) => (
            <ellipse key={x} className="fs-fall" style={{ animationDelay: delay + "s", transformBox: "fill-box", transformOrigin: "center" }} cx={x} cy={y} rx="3" ry="1.6" fill="#a3e635" />
          ))}

          {/* কুঁড়েঘর */}
          <rect x="68" y="60" width="42" height="24" fill="#d6a46a" />
          <path d="M60 62L89 42L118 62Z" fill="#a16207" />
          <rect x="84" y="68" width="10" height="16" fill="#78350f" />
          <rect x="72" y="66" width="8" height="8" fill={night || phase === "evening" ? "#fde047" : "#78350f"} />

          {/* মুরগি: ঘরের সামনে দিয়ে যাওয়ার অংশ */}
          {!night &&
            hens.map((h) => (
              <g key={h.color} className={phase === "evening" ? "fs-hen-in" : "fs-hen-front"} style={{ animationDelay: h.delay + "s" }}>
                <g transform="scale(-1 1)">
                  <Hen color={h.color} />
                </g>
              </g>
            ))}

          {/* রান্নার ধোঁয়া: সকাল ও সন্ধ্যায় */}
          <rect x="99" y="44" width="5" height="10" fill="#7c2d12" />
          {(phase === "morning" || phase === "evening") &&
            [0, 1.5, 3].map((delay) => (
              <circle key={delay} className="fs-smoke" style={{ animationDelay: delay + "s", transformBox: "fill-box", transformOrigin: "center" }} cx="101.5" cy="41" r="3.5" fill="#e5e7eb" />
            ))}

          {/* হাঁস */}
          {!night && (
            <>
              {[[11, 88, 0], [32, 89, -0.6]].map(([x, y, delay]) => (
                <g key={x} transform={`translate(${x} ${y})`}>
                  <g {...goHome(89 - Number(x), 79 - Number(y))}>
                  <g className="fs-waddle" style={{ animationDelay: delay + "s" }}>
                    <path d="M10-4L14-3L10-1Z" fill="#f97316" />
                    <path d="M-11 5H11" stroke="#e0f2fe" strokeWidth="1" />
                    <path d="M-9-3Q-6 0-2-1L5-1Q4-8 8-8Q12-7 10-2Q9 5 0 5Q-8 5-9-3Z" fill="#fff" />
                    <circle cx="8.5" cy="-5" r=".8" fill="#1c1917" />
                  </g>
                </g>
                </g>
              ))}
            </>
          )}

          {/* জোনাকি */}
          {night &&
            [[125, 70], [175, 64], [205, 82], [52, 74]].map(([x, y], i) => (
              <circle key={i} className="fs-blink" style={{ animationDelay: i * 0.6 + "s" }} cx={x} cy={y} r="2" fill="#bef264" />
            ))}
        </svg>
        {/* সাইনবোর্ড: পর্দার বাঁ কিনারায়, পুকুরের ওপরে ডাঙায় */}
        <svg className="absolute" style={{ left: 6, bottom: "16%" }} width="42" height="42" viewBox="0 0 36 36">
          {night && (
            <>
              <circle className="fs-blink" cx="18" cy="5" r="5" fill="#fde047" opacity=".35" />
              <rect x="16" y="2" width="4" height="6" rx="1.5" fill="#fde047" stroke="#1c1917" />
            </>
          )}
          <path d="M8 27V36M28 27V36" stroke="#a16207" strokeWidth="3" />
          <rect x="1" y="9" width="34" height="20" rx="2" fill="#fef3c7" stroke="#78350f" strokeWidth="2" />
          <text x="18" y="18" textAnchor="middle" fontSize="8" fontWeight="700" fill="#14532d" textLength="27" lengthAdjust="spacingAndGlyphs">Farmer</text>
          <text x="18" y="26" textAnchor="middle" fontSize="8" fontWeight="700" fill="#14532d" textLength="25" lengthAdjust="spacingAndGlyphs">Kamol</text>
        </svg>
      </div>
    </div>
  );
}