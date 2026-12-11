"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// "Add" / "Add to Cart" / "🛒 Add" বাটন চেনার জন্য (পুরো লেখা মিলতে হবে, তাই "Added" ধরবে না)
const CART_BTN = /^(🛒\s*)?Add( to Cart)?$/i;

// অর্ডার/কার্টের লিংক
const BLOCKED_LINKS = [
  'a[href="/order"]',
  'a[href^="/order?"]',
  'a[href="/cart"]',
  'a[href^="/cart?"]',
  'a[href="/en/order"]',
  'a[href^="/en/order?"]',
  'a[href="/en/cart"]',
  'a[href^="/en/cart?"]',
  "[data-orders-blocked]",
].join(",");

// অর্ডার বন্ধ থাকলে (/admin/settings-এর সুইচ) সাইটজুড়ে ব্যানার + অর্ডার/কার্ট বাটন নিষ্ক্রিয়
let lastCheckAt = 0; // শেষ চেকের সময় (পেজ বদলালেও থাকে)

export default function OrdersClosedGuard() {
  const pathname = usePathname();
  const isEn = pathname === "/en" || pathname.startsWith("/en/");
  const [closed, setClosed] = useState(false);

  // অবস্থা জানা: পেজ লোডের একটু পরে, পেজ বদলালে, আর ট্যাব আবার সামনে এলে
  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const r = await fetch("/api/settings/orders-status", {
          cache: "no-store",
        });
        const d = await r.json();
        if (d?.enabled !== false) {
          if (alive) setClosed(false);
          return;
        }
        // বন্ধ থাকলে: এজেন্ট লগইন থাকলে তাকে আটকানো হবে না
        let isAgent = false;
        try {
          const a = await fetch("/api/agent/me", { cache: "no-store" });
          const ad = await a.json();
          isAgent = Boolean(ad?.agent?.name);
        } catch {}
        if (alive) setClosed(!isAgent);
      } catch {}
    };
    // পেজ বদলালে বারবার নয় — শেষ চেকের ৬০ সেকেন্ডের মধ্যে হলে বাদ
    const run = () => {
      if (Date.now() - lastCheckAt < 60000) return;
      lastCheckAt = Date.now();
      check();
    };
    const timer = setTimeout(run, 800);
    const onVisible = () => {
      if (document.visibilityState === "visible") run();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [pathname]);

  // বন্ধ থাকলে বাটন চিহ্নিত করা ও ক্লিক আটকানো
  useEffect(() => {
    const root = document.documentElement;
    if (!closed) {
      root.removeAttribute("data-orders-closed");
      return;
    }
    root.setAttribute("data-orders-closed", "1");

    const mark = () => {
      document.querySelectorAll("button").forEach((b) => {
        if (CART_BTN.test((b.textContent || "").trim())) {
          b.setAttribute("data-orders-blocked", "1");
        }
      });
    };
    mark();
    let raf = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(mark);
    });
    mo.observe(document.body, { childList: true, subtree: true });

    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null;
      if (el?.closest(BLOCKED_LINKS)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    document.addEventListener("click", onClick, true);

    return () => {
      root.removeAttribute("data-orders-closed");
      mo.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick, true);
      document
        .querySelectorAll("[data-orders-blocked]")
        .forEach((b) => b.removeAttribute("data-orders-blocked"));
    };
  }, [closed]);

  if (!closed) return null;

  return (
    <div className="fixed top-0 left-0 w-full h-8 z-[65] bg-red-700 text-white text-[11px] md:text-sm font-bold flex items-center justify-center px-2 text-center">
      {isEn
        ? "⚠️ Online ordering is temporarily closed. Please order by phone or WhatsApp."
        : "⚠️ সাময়িকভাবে অনলাইন অর্ডার বন্ধ আছে — ফোন বা WhatsApp-এ অর্ডার করুন"}
    </div>
  );
}