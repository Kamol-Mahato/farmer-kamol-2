"use client";
import { useEffect, useState } from "react";

export default function LandingStickyBar({
  locale = "bn",
  mode,
  whatsappHref,
  phoneHref,
}: {
  locale?: "bn" | "en";
  mode: "products" | "contact";
  whatsappHref: string;
  phoneHref: string;
}) {
  const isEn = locale === "en";
  // শুরুতে true ধরা হয়েছে, যাতে লোডের সময় বার ঝলক না দেয়
  const [productsVisible, setProductsVisible] = useState(true);
  const [ctaVisible, setCtaVisible] = useState(true);
  const [footerVisible, setFooterVisible] = useState(false);

  useEffect(() => {
    const watch = (id: string, set: (v: boolean) => void) => {
      const el = document.getElementById(id);
      if (!el) {
        set(false);
        return () => {};
      }
      // নিচের মেনু বারের জায়গা বাদ দিয়ে হিসাব
      const io = new IntersectionObserver(
        ([entry]) => set(entry.isIntersecting),
        { rootMargin: "0px 0px -70px 0px" },
      );
      io.observe(el);
      return () => io.disconnect();
    };
    const a =
      mode === "products"
        ? watch("lp-products", setProductsVisible)
        : () => {};
        const b = watch("lp-cta", setCtaVisible);
        let c: () => void = () => {};
        const footerEl = document.querySelector("footer");
        if (footerEl) {
          const io = new IntersectionObserver(
            ([entry]) => setFooterVisible(entry.isIntersecting),
            { rootMargin: "0px 0px -70px 0px" },
          );
          io.observe(footerEl);
          c = () => io.disconnect();
        }
        return () => {
          a();
          b();
          c();
        };
  }, [mode]);

  const show =
    !(mode === "products" && productsVisible) && !ctaVisible && !footerVisible;

  const whatsappBtn = (
    <a
      href={whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      className="flex-1 py-2.5 rounded-xl font-bold text-sm text-center bg-green-600 text-white hover:bg-green-700 active:scale-95 transition"
    >
      💬 WhatsApp
    </a>
  );

  return (
    <div
      aria-hidden={!show}
      className={`md:hidden fixed left-0 right-0 bottom-[65px] z-[55] bg-white border-t border-gray-200 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] pl-3 pr-[68px] py-2 transition-transform duration-200 ${
        show ? "translate-y-0" : "translate-y-[250%] pointer-events-none"
      }`}
    >
      <div className="flex gap-2">
        {mode === "products" ? (
          <button
            type="button"
            onClick={() =>
              document
                .getElementById("lp-products")
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            className="flex-1 py-2.5 rounded-xl font-bold text-sm bg-green-800 text-white hover:bg-green-900 active:scale-95 transition"
          >
            {isEn ? "🛒 View products" : "🛒 পণ্য দেখুন"}
          </button>
        ) : (
          <a
            href={phoneHref}
            className="flex-1 py-2.5 rounded-xl font-bold text-sm text-center bg-green-800 text-white hover:bg-green-900 active:scale-95 transition"
          >
            {isEn ? "📞 Call" : "📞 ফোন"}
          </a>
        )}
        {whatsappBtn}
      </div>
    </div>
  );
}