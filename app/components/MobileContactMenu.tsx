"use client";
import { useEffect, useRef } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import { siteConfig } from "@/lib/siteConfig";

type Props = {
  isEn: boolean;
  open: boolean;
  setOpen: (v: boolean) => void;
  chatOpen?: boolean;
  onChat?: () => void;
  onCloseChat?: () => void;
  unread?: number;
};

const item = "fk-pop flex items-center justify-end gap-2";
const label = "fk-label whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-xs font-bold text-gray-800 shadow-lg";
const circle = "flex h-12 w-12 items-center justify-center rounded-full text-xl text-white shadow-xl mr-1.5";

export default function MobileContactMenu({ isEn, open, setOpen, chatOpen, onChat, onCloseChat, unread = 0 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  // বাইরে ছুঁলে বন্ধ
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close, true);
    return () => document.removeEventListener("click", close, true);
  }, [open, setOpen]);

  const showX = open || chatOpen;

  return (
    <div ref={ref} className="relative md:hidden">
      <style>{`
        @keyframes fkPop { from { opacity: 0; transform: translateY(24px) scale(.5) } to { opacity: 1; transform: none } }
        @keyframes fkLabel { from { opacity: 0; transform: translateX(18px) } to { opacity: 1; transform: none } }
        @keyframes fkTurn { from { opacity: 0; transform: rotate(-120deg) scale(.5) } to { opacity: 1; transform: none } }
        .fk-pop { animation: fkPop .38s cubic-bezier(.34,1.56,.64,1) both; transform-origin: right center }
        .fk-label { animation: fkLabel .3s ease-out both; animation-delay: inherit }
        .fk-turn { display: inline-block; animation: fkTurn .3s ease-out both }
        @media (prefers-reduced-motion: reduce) { .fk-pop, .fk-label, .fk-turn { animation: none } }
      `}</style>
      {open && (
        <div className="absolute bottom-full right-0 mb-3 flex flex-col items-end gap-3">
          <a href={"tel:" + siteConfig.contact.phone} style={{ animationDelay: onChat ? "140ms" : "70ms" }} className={item} onClick={() => {
            sendGAEvent({ event: "phone_click", value: "floating_menu" });
            setOpen(false);
          }}>
            <span className={label}>{siteConfig.contact.phoneDisplay}</span>
            <span className={circle + " bg-blue-600"}>📞</span>
          </a>
          <a href={"https://wa.me/" + siteConfig.contact.whatsapp} target="_blank" rel="noopener noreferrer" style={{ animationDelay: onChat ? "70ms" : "0ms" }} className={item} onClick={() => {
            sendGAEvent({ event: "whatsapp_click", value: "floating_button" });
            setOpen(false);
          }}>
            <span className={label}>WhatsApp</span>
            <span className={circle + " bg-[#25D366]"}>
              <WaIcon className="h-7 w-7" />
            </span>
          </a>
          {onChat && (
            <button type="button" className={item} onClick={() => { setOpen(false); onChat(); }}>
              <span className={label}>{isEn ? "Live Chat" : "লাইভ চ্যাট"}{unread > 0 ? " (" + unread + ")" : ""}</span>
              <span className={circle + " bg-[#055a36]"}>💬</span>
            </button>
          )}
        </div>
      )}

      {!showX && (
        <span aria-hidden className="pointer-events-none absolute right-[-14px] top-1/2 -mt-[34px] h-[68px] w-[68px] rounded-full bg-[conic-gradient(from_0deg,rgba(251,191,36,0.18)_0deg,#fbbf24_70deg,rgba(251,191,36,0.18)_130deg,rgba(251,191,36,0.18)_360deg)] animate-[spin_4s_linear_infinite] motion-reduce:animate-none" />
      )}
      <button
        type="button"
        onClick={() => (chatOpen ? onCloseChat?.() : setOpen(!open))}
        aria-expanded={open}
        aria-label={isEn ? "Contact us" : "যোগাযোগ করুন"}
        className="relative -right-3 flex h-[60px] w-[60px] items-center justify-center rounded-full bg-[#055a36] text-2xl text-white shadow-xl active:scale-95 transition-transform"
      >
        <span key={showX ? "x" : "chat"} className="fk-turn">{showX ? "✕" : "💬"}</span>
        {!showX && unread > 0 && (
          <span className="absolute -top-1 -left-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[11px] font-bold">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
    </div>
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
