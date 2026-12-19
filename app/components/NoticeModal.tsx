"use client";
import { useBackToClose } from "@/app/components/useBackToClose";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import type { PopupContent } from "@/lib/welcomePopup";

const TWELVE_HOURS = 12 * 60 * 60 * 1000;
const SHOW_DELAY = 2500; // LCP খারাপ না হওয়ার জন্য ২.৫ সেকেন্ড পরে দেখানো হচ্ছে
const AUTO_CLOSE = 15000;
const NOTICE_KEY = "farmer_kamol_notice_last_shown"; // সাধারণ শুভেচ্ছা
const POPUP_KEY = "farmer_kamol_popup_last_shown"; // অ্যাডমিনের কাস্টম পপআপ (শুভেচ্ছা মোড)
const OFFER_KEY = "farmer_kamol_offer_seen"; // অফার মোড — প্রতি ভিজিটে একবার

// অফার মোড: এই ভিজিটে (ট্যাবে) এই ভার্সন দেখানো হয়েছে কিনা (sessionStorage)
// শুভেচ্ছা মোড: ১২ ঘণ্টায় একবার (localStorage); পপআপ বদলালে সঙ্গে সঙ্গে আবার দেখাবে
function shouldShow(content: PopupContent | null): boolean {
  try {
    if (content?.mode === "OFFER") {
      return sessionStorage.getItem(OFFER_KEY) !== content.version;
    }
    const raw = localStorage.getItem(content ? POPUP_KEY : NOTICE_KEY);
    if (!raw) return true;
    const [time, ver] = raw.split("|");
    if (content && ver !== content.version) return true;
    return Date.now() - parseInt(time) > TWELVE_HOURS;
  } catch {
    return true;
  }
}

function markShown(content: PopupContent | null) {
  try {
    if (content?.mode === "OFFER") {
      sessionStorage.setItem(OFFER_KEY, content.version);
    } else if (content) {
      localStorage.setItem(POPUP_KEY, `${Date.now()}|${content.version}`);
    } else {
      localStorage.setItem(NOTICE_KEY, Date.now().toString());
    }
  } catch {}
}

export default function NoticeModal({
  content = null,
}: {
  content?: PopupContent | null;
}) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [imageOk, setImageOk] = useState(true);

  useEffect(() => {
    if (!shouldShow(content)) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, SHOW_DELAY);
    });
    // ছবি আগে লোড হয়ে নেবে, যেন সাদা বক্স আগে দেখা না দেয়
    const imageReady = content?.image
      ? new Promise<boolean>((resolve) => {
          const img = new window.Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src = content.image;
        })
      : Promise.resolve(true);
    Promise.all([wait, imageReady]).then(([, ok]) => {
      if (cancelled) return;
      if (!ok && !content?.text) return; // ছবি আসেনি আর লেখাও নেই
      setImageOk(ok);
      setIsVisible(true);
      markShown(content);
    });
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [content]);

  useEffect(() => {
    if (isPaused || !isVisible) return; // পজ থাকলে টাইমার চলবে না
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, AUTO_CLOSE);
    return () => clearTimeout(timer);
  }, [isPaused, isVisible]);

  useBackToClose(isVisible, () => setIsVisible(false));

  const link = content?.link ?? "";
  const isInternal = link.startsWith("/");
  const isWeb = /^https?:/i.test(link);

  function handleLinkClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (isInternal) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      // আগে পপআপের history ধাপটা সরে যাক, তারপর পেজে যাওয়া
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        router.push(link);
      };
      window.addEventListener("popstate", go, { once: true });
      setTimeout(go, 400);
    }
    setIsVisible(false);
  }

  if (!isVisible) return null;

  const hasContent = !!content;
  const showImage = !!content?.image && imageOk;

  const inner = content ? (
    <>
      {showImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={content.image}
          alt="অফার"
          className="w-full h-auto max-h-[75vh] object-contain block"
        />
      )}
      {content.text && (
        <p className="p-5 text-lg text-gray-800 leading-relaxed whitespace-pre-line">
          {content.text}
        </p>
      )}
    </>
  ) : null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/60 p-4">
      {/* মাউস বা টাচ করলে পজ হবে */}
      <div
        className={`bg-white rounded-2xl shadow-2xl relative max-w-lg w-full text-center border-4 border-green-700 ${
          hasContent ? "overflow-hidden" : "p-8"
        }`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <button
          onClick={() => setIsVisible(false)}
          aria-label="বন্ধ করুন"
          className={
            hasContent
              ? "absolute top-2 right-2 z-10 w-9 h-9 rounded-full bg-white/90 shadow text-gray-700 hover:text-black font-bold text-xl leading-none"
              : "absolute top-4 right-6 text-gray-500 hover:text-black font-bold text-2xl"
          }
        >
          ✕
        </button>

        {content ? (
          link ? (
            <a
              href={link}
              target={isWeb ? "_blank" : undefined}
              rel={isWeb ? "noopener noreferrer" : undefined}
              onClick={handleLinkClick}
              className="block"
            >
              {inner}
            </a>
          ) : (
            <div>{inner}</div>
          )
        ) : (
          <>
            <h3 className="text-2xl font-bold text-green-800 mb-4">স্বাগতম </h3>
            <p className="text-lg text-gray-700 leading-relaxed">
              " Farmer Kamol " ওয়েব সাইটে আপনাকে স্বাগতম , আমাদের সকল পণ্য গুলো
              পেয়ে যাবেন এখানেই !এখনই অর্ডার করুন!একই সাথে আমাদের কৃষি বিষয়ক
              ভিডিও গুলোও দেখতে পারবেন এখানেই। "ধন্যবাদ "
            </p>
          </>
        )}
      </div>
    </div>
  );
}
