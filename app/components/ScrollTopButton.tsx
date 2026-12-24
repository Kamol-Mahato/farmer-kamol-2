"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPath } from "@/lib/i18n";

// ↑ বাটন: পিসিতে কিছুটা স্ক্রলের পর, মোবাইলে "অংশীদার হোন" সেকশন থেকে
export default function ScrollTopButton({ hideOnMobile = false }: { hideOnMobile?: boolean }) {
  const [show, setShow] = useState(false);
  const [progress, setProgress] = useState(0);
  const pathname = usePathname();
  const label = getLocaleFromPath(pathname) === "en" ? "Back to top" : "উপরে যান";

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const section = window.innerWidth < 768 ? document.getElementById("invest-section") : null;
      // সেকশন না থাকা পেজে আগের মতো ৭০০px স্ক্রলের পর
      setShow(section ? section.getClientRects().length > 0 && section.getBoundingClientRect().bottom <= 80 : window.scrollY > 700);
      setProgress(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`fk-top-btn ${hideOnMobile ? "hidden md:flex" : "flex"} fixed right-[0.60rem] bottom-[11rem] md:right-6 md:bottom-[11rem] z-[60] h-11 w-11 items-center justify-center rounded-full bg-green-800 text-white shadow-lg transition-all duration-300 hover:bg-green-700 ${show ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <svg viewBox="0 0 48 48" fill="none" strokeWidth={3} className="absolute -inset-1 h-[52px] w-[52px] -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r="22" stroke="#bbf7d0" />
        <circle cx="24" cy="24" r="22" stroke="#facc15" strokeLinecap="round" pathLength={100} strokeDasharray="100" strokeDashoffset={100 - progress * 100} />
      </svg>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
      </svg>
    </button>
  );
}
