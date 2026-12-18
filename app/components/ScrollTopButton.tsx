"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPath } from "@/lib/i18n";

// শুধু পিসিতে: কিছুটা স্ক্রলের পর বাঁ দিকের কোণে ছোট ↑ বাটন
export default function ScrollTopButton() {
  const [show, setShow] = useState(false);
  const label = getLocaleFromPath(usePathname()) === "en" ? "Back to top" : "উপরে যান";

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`hidden md:flex fixed right-6 bottom-[11rem] z-[60] h-11 w-11 items-center justify-center rounded-full bg-green-800 text-white shadow-lg ring-2 ring-white transition-all duration-300 hover:bg-green-700 ${show ? "opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} className="h-5 w-5" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
      </svg>
    </button>
  );
}
