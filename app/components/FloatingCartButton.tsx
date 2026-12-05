"use client";
import Link from "next/link";
import { ShoppingBag, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPath, localizeHref } from "@/lib/i18n";
const DISMISS_KEY = "farmer_kamol_cart_dismissed_at";
const RESHOW_AFTER_MS = 30 * 60 * 1000; // ৩০ মিনিট
export default function FloatingCartButton() {
  const pathname = usePathname();
  const locale = getLocaleFromPath(pathname);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const lastScrollY = useRef(0);
  const current = useRef(0);
  const target = useRef(0);
  const rafId = useRef<number | null>(null);
  const reshowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  // ✅ dismiss করার সময় localStorage-এ timestamp সেভ করা
  const handleClose = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, Date.now().toString());
    } catch {}
  };
  // ✅ পেজ লোড হওয়ার সময় dismiss-timestamp চেক করা
  const checkDismissState = () => {
    try {
      const savedAt = localStorage.getItem(DISMISS_KEY);
      if (!savedAt) {
        setDismissed(false);
        return;
      }
      const elapsed = Date.now() - parseInt(savedAt, 10);
      if (elapsed < RESHOW_AFTER_MS) {
        setDismissed(true);
        // ✅ বাকি সময় পার হলে নিজে থেকেই আবার দেখাবে (refresh না করলেও)
        if (reshowTimer.current) clearTimeout(reshowTimer.current);
        reshowTimer.current = setTimeout(() => {
          setDismissed(false);
          localStorage.removeItem(DISMISS_KEY);
        }, RESHOW_AFTER_MS - elapsed);
      } else {
        setDismissed(false);
        localStorage.removeItem(DISMISS_KEY);
      }
    } catch {
      setDismissed(false);
    }
  };
  const checkCart = () => {
    try {
      const saved = localStorage.getItem("farmer_kamol_cart");
      if (saved) {
        const items = JSON.parse(saved);
        const total = items.reduce(
          (sum: number, item: any) => sum + (item.quantity || 1),
          0,
        );
        // 💰 মোট টাকা = দাম × পরিমাণের যোগফল
        const amount = items.reduce(
          (sum: number, item: any) =>
            sum + (Number(item.price) || 0) * (item.quantity || 1),
          0,
        );
        setCartCount(total);
        setCartTotal(amount);
        // ✅ item add হলে সাথে সাথেই ফিরে আসবে, dismiss-timer বাতিল
        if (total > 0) {
          setDismissed(false);
          try {
            localStorage.removeItem(DISMISS_KEY);
          } catch {}
          if (reshowTimer.current) clearTimeout(reshowTimer.current);
        }
      } else {
        setCartCount(0);
        setCartTotal(0);
      }
    } catch {
      setCartCount(0);
      setCartTotal(0);
    }
  };
  useEffect(() => {
    checkDismissState();
    checkCart();
    window.addEventListener("cartUpdated", checkCart);
    window.addEventListener("storage", checkCart);
    const pulseInterval = setInterval(() => {
      setIsVisible((prev) => !prev);
    }, 4000);
    if (cartCount > 0) {
      setIsVisible(true);
      clearInterval(pulseInterval);
    }
    lastScrollY.current = window.scrollY;
    function handleScroll() {
      const scrollY = window.scrollY;
      const delta = scrollY - lastScrollY.current;
      lastScrollY.current = scrollY;
      target.current = Math.max(-18, Math.min(18, -delta * 0.6));
    }
    function animate() {
      current.current += (target.current - current.current) * 0.12;
      target.current *= 0.9;
      if (wrapperRef.current) {
        wrapperRef.current.style.transform = `translateY(calc(-50% + ${current.current.toFixed(2)}px))`;
      }
      rafId.current = requestAnimationFrame(animate);
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    rafId.current = requestAnimationFrame(animate);
    return () => {
      window.removeEventListener("cartUpdated", checkCart);
      window.removeEventListener("storage", checkCart);
      window.removeEventListener("scroll", handleScroll);
      clearInterval(pulseInterval);
      if (rafId.current) cancelAnimationFrame(rafId.current);
      if (reshowTimer.current) clearTimeout(reshowTimer.current);
    };
  }, []);
  // ✅ এখন সব পাবলিক পেজে দেখাবে (home-only restriction তোলা হয়েছে)
  if (cartCount === 0 && dismissed) return null;
  if (cartCount === 0 && !isVisible) return null;
  return (
    <div ref={wrapperRef} className="fixed right-0 top-1/2 z-[60]">
      <div className="relative">
      <Link
          href={localizeHref("/cart", locale)}
          className={`block w-[66px] sm:w-[92px] overflow-hidden rounded-l-2xl border border-r-0 border-green-700 bg-white shadow-xl transition-opacity duration-[3000ms] ease-in-out ${
            cartCount === 0 && !isVisible ? "opacity-30" : "opacity-100"
          }`}
          aria-label={locale === "en" ? "Go to cart" : "কার্টে যান"}
        >
          {/* উপরে সবুজ অংশ: ব্যাগ আইকন + আইটেম সংখ্যা */}
          <div className="flex flex-col items-center gap-1 bg-green-700 pt-2 pb-1.5 text-white sm:pt-3 sm:pb-2.5 transition-colors hover:bg-green-600">
            <ShoppingBag className="w-5 h-5 sm:w-7 sm:h-7" strokeWidth={2.2} />
            <span className="text-[10px] sm:text-xs font-bold whitespace-nowrap">
              {cartCount} {locale === "en" ? "Items" : "আইটেম"}
            </span>
          </div>
          {/* নিচে সাদা অংশ: মোট টাকা */}
          <div className="bg-white px-0.5 py-1 text-center text-[10px] sm:py-1.5 sm:text-sm font-extrabold text-green-700 whitespace-nowrap">
            ৳
            {cartTotal.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </Link>
        {cartCount === 0 && (
          <button
            type="button"
            onClick={handleClose}
            aria-label={locale === "en" ? "Close" : "বন্ধ করুন"}
            className="absolute -top-2.5 -left-2.5 w-6 h-6 sm:w-7 sm:h-7 bg-gray-700 text-white rounded-full flex items-center justify-center shadow-md ring-2 ring-white active:scale-90 transition-transform z-10"
          >
            <X className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" strokeWidth={3} />
          </button>
        )}
      </div>
    </div>
  );
}
