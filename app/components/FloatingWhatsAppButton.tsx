"use client";
import { usePathname } from "next/navigation";
import { getLocaleFromPath } from "@/lib/i18n";
import { sendGAEvent } from "@next/third-parties/google";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/siteConfig";
import MobileContactMenu from "./MobileContactMenu";

const WA_MIN_KEY = "fk_wa_min_at"; // মিনিমাইজ করার সময়
const WA_MIN_MS = 24 * 60 * 60 * 1000; // ২৪ ঘণ্টা

export default function FloatingWhatsAppButton() {
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname);
  const [minimized, setMinimized] = useState<boolean | null>(null);

  const restore = () => {
    setMinimized(false);
    try {
      localStorage.removeItem(WA_MIN_KEY);
    } catch {}
  };

  const minimize = () => {
    setMinimized(true);
    try {
      localStorage.setItem(WA_MIN_KEY, Date.now().toString());
    } catch {}
  };

  useEffect(() => {
    // 📱 মোবাইলে শুরু থেকেই মিনিমাইজ, ইউজার খুললে খুলবে। পিসিতে আগের মতো ডিফল্ট খোলা
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    let initial = mobile;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const saved = mobile ? null : localStorage.getItem(WA_MIN_KEY);
      if (saved) {
        const left = WA_MIN_MS - (Date.now() - parseInt(saved, 10));
        if (left > 0) {
          initial = true;
          timer = setTimeout(restore, left);
        } else {
          localStorage.removeItem(WA_MIN_KEY);
        }
      }
    } catch {}
    setMinimized(initial);
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, []);

  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(false), [pathname]);

  if (minimized === null) return null;

  // ইনভেস্ট পেজে লাইভ চ্যাট নেই, তাই মোবাইল মেনু এখান থেকে
  const isInvest = /^(\/en)?\/invest(\/|$)/.test(pathname);

  return (
    <>
    {isInvest && (
      <div className="fixed right-4 bottom-20 z-[60] md:hidden">
        {menuOpen && <style>{".fk-top-btn{display:none !important}"}</style>}
        <MobileContactMenu isEn={locale === "en"} open={menuOpen} setOpen={setMenuOpen} />
      </div>
    )}
    <div className="fixed right-4 bottom-20 md:bottom-6 z-[60] max-md:hidden">
      <div className="relative">
        {/* ◀ মিনিমাইজ অবস্থায় ডান কিনারার ছোট ট্যাব (স্মুথ স্লাইড ইন) */}
        <button
          type="button"
          onClick={restore}
          tabIndex={minimized ? 0 : -1}
          aria-label={locale === "en" ? "Show WhatsApp" : "WhatsApp দেখান"}
          className={`absolute -right-4 top-1/2 -mt-6 flex h-12 w-7 items-center justify-center rounded-l-full bg-[#25D366] text-white shadow-lg cursor-pointer transition-all duration-500 ease-in-out hover:w-9 motion-reduce:transition-none ${
            minimized
              ? "translate-x-0 opacity-100"
              : "translate-x-full opacity-0 pointer-events-none"
          }`}
        >
          <svg
            className="h-4 w-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>

        {/* মূল বাটন (মিনিমাইজ হলে ডানে স্লাইড করে বেরিয়ে যায়) */}
        <div
          aria-hidden={minimized}
          className={`relative transition-all duration-500 ease-in-out motion-reduce:transition-none ${
            minimized
              ? "translate-x-[calc(100%+1rem)] opacity-0 pointer-events-none"
              : "translate-x-0 opacity-100"
          }`}
        >
          {/* ✨ ঘুরন্ত রিং — শুধু মোবাইলে */}
          <span
            aria-hidden
            className="pointer-events-none absolute right-[-3px] top-1/2 -mt-[34px] h-[68px] w-[68px] rounded-full bg-[conic-gradient(from_0deg,rgba(251,191,36,0.18)_0deg,#f024fb_70deg,rgba(251,191,36,0.18)_130deg,rgba(251,191,36,0.18)_360deg)] animate-[spin_5.5s_linear_infinite] motion-reduce:animate-none md:hidden"
          />

          <a
            href={"https://wa.me/" + siteConfig.contact.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={minimized ? -1 : 0}
            aria-label={
              locale === "en"
                ? "Contact us on WhatsApp"
                : "WhatsApp-এ যোগাযোগ করুন"
            }
            className="group relative flex h-[60px] w-[60px] md:h-14 md:w-34 items-center justify-center md:justify-start md:pl-1.5 rounded-full bg-[#25D366] hover:bg-[#1ebe57] text-white shadow-xl hover:scale-105 active:scale-95 transition-transform duration-200"
            onClick={() =>
              sendGAEvent({ event: "whatsapp_click", value: "floating_button" })
            }
          >
            {/* মোবাইল: শুধু আইকন */}
            <WaIcon className="h-8 w-8 md:hidden" />
            {/* পিসি: সাদা গোল আইকন + লেখা */}
            <span className="hidden md:flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#25D366] shadow">
              <WaIcon className="h-7 w-7" />
            </span>
            <span className="hidden md:block ml-2.5 whitespace-nowrap text-sm font-bold">
              WhatsApp
            </span>
          </a>

          {/* ➖ মিনিমাইজ বাটন (কার্টের ক্রস বাটনের মতো, ডান কোণায়) */}
          <button
            type="button"
            onClick={minimize}
            tabIndex={minimized ? -1 : 0}
            aria-label={locale === "en" ? "Minimize WhatsApp" : "WhatsApp ছোট করুন"}
            className="absolute -top-1.5 -right-1.5 md:-top-2 md:right-3 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-gray-700 text-white shadow-md ring-2 ring-white active:scale-90 transition-transform cursor-pointer"
          >
            <svg
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
            >
              <path d="M6 12h12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

function WaIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.4 1.26 4.83L2 22l5.44-1.43a9.86 9.86 0 0 0 4.6 1.17h.01c5.46 0 9.9-4.45 9.9-9.91C21.96 6.45 17.5 2 12.04 2zm5.8 14.1c-.24.68-1.4 1.33-1.93 1.4-.49.07-1.1.1-1.78-.11-.4-.13-.92-.3-1.58-.58-2.8-1.2-4.62-4.03-4.76-4.22-.14-.19-1.14-1.52-1.14-2.9 0-1.37.72-2.03.97-2.31.25-.28.55-.35.73-.35.18 0 .37 0 .53.01.17.01.4-.06.62.48.24.58.8 2 .87 2.15.07.14.12.32.02.5-.09.19-.15.3-.29.46-.14.16-.29.36-.42.48-.14.13-.29.28-.13.55.17.28.75 1.24 1.62 2.01 1.12 1 2.06 1.31 2.35 1.46.29.15.46.13.63-.05.17-.18.71-.83.9-1.11.19-.28.38-.24.63-.14.25.1 1.6.75 1.87.89.27.14.45.21.52.32.07.12.07.63-.17 1.31z" />
    </svg>
  );
}