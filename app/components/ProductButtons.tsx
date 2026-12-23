"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

type Props = {
  locale?: "bn" | "en";
  isNegotiable: boolean;
  whatsappHref: string;
  orderHref: string;
  isOutOfStock: boolean;
  added: boolean;
  onAddToCart: () => void;
  sizeLabel: string;
  price: number;
  children?: React.ReactNode;
  videoHref?: string | null;
};

export default function ProductButtons({
  locale = "bn",
  isNegotiable,
  whatsappHref,
  orderHref,
  isOutOfStock,
  added,
  onAddToCart,
  sizeLabel,
  price,
  children,
  videoHref,
}: Props) {
  const isEn = locale === "en";
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // শুরুতে true ধরা হয়েছে, যাতে লোডের সময় স্টিকি বার ঝলক না দেয়
  const [topVisible, setTopVisible] = useState(true);
  const [bottomVisible, setBottomVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const watch = (
      el: HTMLElement | null,
      set: (v: boolean) => void,
    ): (() => void) => {
      if (!el) return () => {};
      // নিচের মেনু বারের জায়গা বাদ দিয়ে হিসাব
      const io = new IntersectionObserver(
        ([entry]) => set(entry.isIntersecting),
        { rootMargin: "0px 0px -70px 0px" },
      );
      io.observe(el);
      return () => io.disconnect();
    };
    const a = watch(topRef.current, setTopVisible);
    const b = watch(bottomRef.current, setBottomVisible);
    const c = watch(document.querySelector("footer"), setFooterVisible);
    return () => {
      a();
      b();
      c();
    };
  }, []);

  const showSticky = !topVisible && !bottomVisible && !footerVisible;

  const whatsappBtn = (compact: boolean) => (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      className={`w-full rounded-xl font-bold flex items-center justify-center gap-2 bg-green-700 text-white hover:bg-green-600 active:scale-95 transition ${
        compact ? "py-2.5 text-sm" : "py-2.5 text-sm"
      }`}
    >
      {isEn ? "💬 Contact via WhatsApp" : "💬 WhatsApp এ যোগাযোগ করুন"}
    </a>
  );

  const row = (compact: boolean) => {
    if (isNegotiable) return whatsappBtn(compact);
    const pad = compact ? "py-2 text-sm" : "py-2 text-base";
    return (
      <div className="flex gap-3 w-full">
        <button
          type="button"
          onClick={onAddToCart}
          disabled={isOutOfStock}
          className={`flex-1 ${pad} rounded-xl font-bold transition border-2 ${
            isOutOfStock
              ? "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed"
              : added
                ? "border-green-500 bg-green-500 text-white scale-95"
                : "border-green-600 bg-white text-green-700 hover:bg-green-50"
          }`}
        >
          {added
            ? isEn
              ? "✓ Added"
              : "✓ যোগ হয়েছে"
            : compact
              ? "🛒 Add"
              : "🛒 Add to Cart"}
        </button>
        <Link
          href={isOutOfStock ? "#" : orderHref}
          className={`flex-1 ${pad} rounded-xl font-bold flex items-center justify-center text-center transition ${
            isOutOfStock
              ? "bg-gray-100 text-gray-500 cursor-not-allowed pointer-events-none"
              : "bg-green-700 text-white hover:bg-green-600 active:scale-95"
          }`}
        >
          {isEn ? "Order Now" : "অর্ডার করুন"}
        </Link>
      </div>
    );
  };

  const contactBtn =
    "py-2 px-1 rounded-xl font-bold text-sm md:text-base leading-6 whitespace-nowrap flex items-center justify-center gap-1 text-center active:scale-95 transition";

  const contactRow = () => (
    <div className="grid grid-cols-2 gap-3">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`${contactBtn} border-2 border-emerald-600 bg-emerald-50 text-emerald-800 hover:bg-emerald-100`}
      >
        💬 WhatsApp Us
      </a>
      <a
        href={`tel:${siteConfig.contact.phone}`}
        className={`${contactBtn} border-2 border-blue-600 bg-blue-50 text-blue-700 hover:bg-blue-100`}
      >
        <span className="md:hidden">{isEn ? "📞 Call Now" : "📞 কল করুন"}</span>
        <span className="hidden md:inline">
          📞 {siteConfig.contact.phoneDisplay}
        </span>
      </a>
    </div>
  );

  const withVideo = () => (
    <div className="flex flex-col gap-3">
      {!isNegotiable && row(false)}
      {contactRow()}
      {videoHref && (
        <a
          href={videoHref}
          target="_blank"
          rel="noopener noreferrer"
          className="py-1.5 px-2 rounded-xl font-bold text-sm flex items-center justify-center text-center border-2 border-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100 active:scale-95 transition"
        >
          {isEn ? "▶ See how it's made" : "▶ কীভাবে তৈরি হয় দেখুন"}
        </a>
      )}
    </div>
  );

  return (
    <div>
      {/* উপরের বাটন */}
      <div ref={topRef} className="mb-5">
        {withVideo()}
      </div>

      {/* বিবরণ */}
      {children}

      {/* নিচের বাটন */}
      <div ref={bottomRef}>{withVideo()}</div>

      {/* মোবাইল স্টিকি বার */}
      <div
        aria-hidden={!showSticky}
        className={`md:hidden fixed left-0 right-0 bottom-[65px] z-[55] bg-white border-t border-gray-200 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] pl-3 pr-[68px] py-2 transition-transform duration-200 ${
          showSticky ? "translate-y-0" : "translate-y-[250%] pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-3">
          {!isNegotiable && (
            <div className="leading-tight flex-shrink-0">
              <div className="text-[11px] text-gray-500">{sizeLabel}</div>
              <div className="text-base font-extrabold text-black">
                ৳ {price}
              </div>
            </div>
          )}
          {row(true)}
        </div>
      </div>
    </div>
  );
}