"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { getSavePercent } from "@/lib/pricing";
import HeroSlideStack from "@/app/components/HeroSlideStack";
import CrossfadeSwap from "@/app/components/CrossfadeSwap";

type Product = {
  id: number;
  name: string;
  slug: string;
  pricePerUnit: number;
  discountPrice: number | null;
  unit: string;
  images: { imageUrl: string; isPrimary: boolean }[];
};

type HeroVideo = {
  id: number;
  youtubeUrl: string;
  title?: string | null;
  thumbnailUrl?: string | null;
};

interface YTMessage {
  event?: string;
  info?: number;
}

// ✅ YouTube ভিডিও ID বের করা (থাম্বনেইল বানানোর জন্যও ব্যবহার হয়)
function extractYoutubeId(url: string) {
  const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{6,})/);
  return match ? match[1] : null;
}

// ✅ ক্লিক করার পরই এই URL দিয়ে ভিডিও লোড হবে (autoplay এখন user gesture-এর ফলে, তাই mute করার দরকার নেই)
function toYoutubeEmbedUrl(url: string) {
  const videoId = extractYoutubeId(url);
  if (!videoId) return null;
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&playsinline=1&enablejsapi=1&rel=0`;
}

// ✅ iframe লোড হওয়ার পর YouTube-কে "onStateChange" ইভেন্ট পাঠাতে বলা (postMessage API)
function startListening(iframe: HTMLIFrameElement | null) {
  if (!iframe || !iframe.contentWindow) return;
  iframe.contentWindow.postMessage(
    JSON.stringify({ event: "listening", id: 1 }),
    "*",
  );
  iframe.contentWindow.postMessage(
    JSON.stringify({
      event: "command",
      func: "addEventListener",
      args: ["onStateChange"],
    }),
    "*",
  );
}

type MobileQueueItem =
  { kind: "video"; videoIdx: number } | { kind: "product"; productIdx: number };

// থাম্বনেইল অবস্থায় (play না করা পর্যন্ত) কতক্ষণ পর পর পরের স্লাইডে যাবে
const THUMBNAIL_ADVANCE_MS = 10000;

// ⏱ সময় বদলাতে চাইলে শুধু নিচের ৩টা সংখ্যা বদলান (১০০০ = ১ সেকেন্ড)
const PC_PRODUCT_MS = 10000; // PC: প্রতিটা প্রোডাক্ট কতক্ষণ থাকবে
const MOBILE_PRODUCT_MS = 10000; // মোবাইল: প্রতিটা প্রোডাক্ট কতক্ষণ থাকবে
const FADE_MS = 1300; // এক ছবি থেকে আরেক ছবিতে মিশে যাওয়ার সময়

export default function HeroSlider({
  featuredProducts = [],
  heroVideos = [],
}: {
  featuredProducts?: Product[];
  heroVideos?: HeroVideo[];
}) {
  // ===== PC: ভিডিও ও প্রোডাক্ট আলাদা আলাদাভাবে চলবে =====
  const [pcVideoIndex, setPcVideoIndex] = useState(0);
  const [pcProductIndex, setPcProductIndex] = useState(0);
  const pcIframeRef = useRef<HTMLIFrameElement>(null);
  // ✅ true হলে সেই ভিডিওটা আসলে play (iframe) অবস্থায় আছে; false মানে শুধু থাম্বনেইল দেখাচ্ছে
  const [pcPlaying, setPcPlaying] = useState(false);

  // ===== Mobile: ভিডিও + প্রোডাক্ট মিলিয়ে একটাই queue =====
  const [mobileQueueIndex, setMobileQueueIndex] = useState(0);
  const mobileIframeRef = useRef<HTMLIFrameElement>(null);
  const [mobilePlaying, setMobilePlaying] = useState(false);

  const hasVideos = heroVideos.length > 0;

  // Mobile queue বানানো: ভিডিও ১ → সব প্রোডাক্ট → ভিডিও ২ → সব প্রোডাক্ট → ...
  const mobileQueue: MobileQueueItem[] = [];
  if (hasVideos) {
    heroVideos.forEach((_, vIdx) => {
      mobileQueue.push({ kind: "video", videoIdx: vIdx });
      featuredProducts.forEach((_, pIdx) => {
        mobileQueue.push({ kind: "product", productIdx: pIdx });
      });
    });
  } else {
    featuredProducts.forEach((_, pIdx) =>
      mobileQueue.push({ kind: "product", productIdx: pIdx }),
    );
  }
  const mobileTotal = mobileQueue.length || 1;
  const safeMobileIndex = mobileQueueIndex % mobileTotal;
  const currentMobileItem = mobileQueue[safeMobileIndex];
  const currentMobileKind = currentMobileItem?.kind;

  // ===== PC: প্রোডাক্ট অটো-স্লাইড (২.৫ সেকেন্ড পরপর) =====
  useEffect(() => {
    if (featuredProducts.length === 0) return;
    const timer = setInterval(() => {
      setPcProductIndex((prev) => (prev + 1) % featuredProducts.length);
    }, PC_PRODUCT_MS);
    return () => clearInterval(timer);
  }, [featuredProducts.length]);

  // ===== PC: ভিডিও স্লট নতুন index-এ গেলে সবসময় থাম্বনেইল অবস্থা থেকে শুরু হবে =====
  useEffect(() => {
    setPcPlaying(false);
  }, [pcVideoIndex]);

  // ===== PC: ভিডিও যদি play না করা হয় (শুধু থাম্বনেইল), একটা সময় পর অটো পরেরটায় যাবে =====
  useEffect(() => {
    if (heroVideos.length <= 1 || pcPlaying) return;
    const timer = setTimeout(() => {
      setPcVideoIndex((prev) => (prev + 1) % heroVideos.length);
    }, THUMBNAIL_ADVANCE_MS);
    return () => clearTimeout(timer);
  }, [pcVideoIndex, pcPlaying, heroVideos.length]);

  // ===== Mobile: নতুন আইটেমে গেলে ভিডিও থাম্বনেইল অবস্থা থেকে শুরু হবে =====
  useEffect(() => {
    setMobilePlaying(false);
  }, [safeMobileIndex]);

  // ===== Mobile: প্রোডাক্টে ২ সেকেন্ড, অথবা "play না করা" ভিডিও থাম্বনেইলে একটা সময় পর পরের আইটেমে যাওয়া =====
  useEffect(() => {
    if (!currentMobileKind) return;
    if (currentMobileKind === "product") {
      const timer = setTimeout(() => {
        setMobileQueueIndex((prev) => (prev + 1) % mobileTotal);
      }, MOBILE_PRODUCT_MS);
      return () => clearTimeout(timer);
    }
    if (currentMobileKind === "video" && !mobilePlaying) {
      const timer = setTimeout(() => {
        setMobileQueueIndex((prev) => (prev + 1) % mobileTotal);
      }, THUMBNAIL_ADVANCE_MS);
      return () => clearTimeout(timer);
    }
  }, [safeMobileIndex, currentMobileKind, mobileTotal, mobilePlaying]);

  // ===== YouTube "ভিডিও শেষ" ইভেন্ট শোনা (PC ও Mobile দুই জায়গার জন্য) — শুধু play হওয়া ভিডিওর জন্য প্রাসঙ্গিক =====
  useEffect(() => {
    function handleMessage(e: MessageEvent) {
      if (e.origin !== "https://www.youtube.com") return;
      let data: YTMessage;
      try {
        data = JSON.parse(e.data) as YTMessage;
      } catch {
        return;
      }
      if (data.event !== "onStateChange" || data.info !== 0) return; // info === 0 মানে ভিডিও শেষ
      if (e.source === pcIframeRef.current?.contentWindow) {
        setPcVideoIndex((prev) => (prev + 1) % (heroVideos.length || 1));
      }
      if (e.source === mobileIframeRef.current?.contentWindow) {
        setMobileQueueIndex((prev) => (prev + 1) % mobileTotal);
      }
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [heroVideos.length, mobileTotal]);

  function pcPrevVideo() {
    setPcVideoIndex((p) => (p - 1 + heroVideos.length) % heroVideos.length);
  }
  function pcNextVideo() {
    setPcVideoIndex((p) => (p + 1) % heroVideos.length);
  }
  function pcPrevProduct() {
    setPcProductIndex(
      (p) => (p - 1 + featuredProducts.length) % featuredProducts.length,
    );
  }
  function pcNextProduct() {
    setPcProductIndex((p) => (p + 1) % featuredProducts.length);
  }

  function mobilePrev() {
    setMobileQueueIndex((p) => (p - 1 + mobileTotal) % mobileTotal);
  }
  function mobileNext() {
    setMobileQueueIndex((p) => (p + 1) % mobileTotal);
  }

  // মোবাইলে আঙুল দিয়ে বাঁ-ডানে টানলে স্লাইড বদলায়
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const currentPcVideo = hasVideos
    ? heroVideos[pcVideoIndex % heroVideos.length]
    : null;
  const pcYtId = currentPcVideo
    ? extractYoutubeId(currentPcVideo.youtubeUrl)
    : null;
  const pcEmbedUrl = currentPcVideo
    ? toYoutubeEmbedUrl(currentPcVideo.youtubeUrl)
    : null;
  const pcThumb =
    currentPcVideo?.thumbnailUrl ||
    (pcYtId ? `https://img.youtube.com/vi/${pcYtId}/hqdefault.jpg` : null);

  const currentMobileVideo =
    currentMobileItem?.kind === "video" && hasVideos
      ? heroVideos[currentMobileItem.videoIdx]
      : null;
  const mobileYtId = currentMobileVideo
    ? extractYoutubeId(currentMobileVideo.youtubeUrl)
    : null;
  const mobileEmbedUrl = currentMobileVideo
    ? toYoutubeEmbedUrl(currentMobileVideo.youtubeUrl)
    : null;
  const mobileThumb =
    currentMobileVideo?.thumbnailUrl ||
    (mobileYtId
      ? `https://img.youtube.com/vi/${mobileYtId}/hqdefault.jpg`
      : null);

  function renderProductSlide(
    p: Product,
    key: number | string,
    extraClass: string,
    isPriority: boolean = false,
  ) {
    const imageUrl =
      p.images?.[0]?.imageUrl || "/uploads/1781611130414-modhu.jpg";
    const savePercent = getSavePercent(p.pricePerUnit, p.discountPrice);
    return (
      <div key={key} className={`absolute inset-0 ${extraClass}`}>
        <Image
          src={imageUrl}
          alt={p.name}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
          priority={isPriority}
          fetchPriority={isPriority ? "high" : "auto"}
          quality={isPriority ? 80 : 70}
        />
        {savePercent !== null && (
          <span className="absolute top-1.5 right-1.5 z-10 bg-gradient-to-br from-orange-500 to-orange-600 text-white text-[10px] md:text-xs font-bold px-2 py-1 rounded-full shadow-lg animate-save-pop">
            {savePercent}% সেভ
          </span>
        )}
        <div className="hero-panel absolute bottom-0 right-0 bg-white/90 backdrop-blur-sm px-2 py-1 md:px-3 md:py-1.5 rounded-tl-2xl flex flex-col items-end gap-0.5 md:gap-1 text-right">
          <p className="text-sm md:text-lg font-extrabold text-black">
            {p.name}
          </p>
          <p className="text-black text-xs md:text-sm font-bold">
            {p.unit}
          </p>
          <div className="flex items-baseline gap-1">
            {savePercent !== null && (
              <span className="text-xs md:text-sm text-gray-700 line-through">
                ৳ {p.pricePerUnit}
              </span>
            )}
            <p className="text-black text-base md:text-xl font-extrabold">
              ৳ {savePercent !== null ? p.discountPrice : p.pricePerUnit}
            </p>
          </div>
          <Link
            href={`/order?productId=${p.id}`}
            className="bg-yellow-400 hover:bg-yellow-300 text-green-900 px-3 py-1.5 md:px-6 md:py-2 rounded-xl font-bold text-xs md:text-sm transition text-center mt-1"
          >
            🛒 অর্ডার করুন
          </Link>
        </div>
      </div>
    );
  }

  // ✅ ভিডিও থাম্বনেইল + Play বাটন (ক্লিক করলে play হবে)
  function renderChannelLink(
    url: string,
    thumb: string | null,
    title: string,
    isPriority: boolean = false,
  ) {
    const isInternal =
      url.startsWith("/") || /^https?:\/\/(www\.)?farmerkamol\.com/.test(url);
    const label = isInternal
    ? "বিস্তারিত দেখুন"
    : /facebook\.com|fb\.watch/.test(url)
    ? "ফেসবুক পেজে যান"
    : extractYoutubeId(url)
      ? "ইউটিউবে ভিডিও দেখুন"
      : "ইউটিউব চ্যানেলে যান";
    return (
      <a
        href={url}
        target={isInternal ? undefined : "_blank"}
        rel={isInternal ? undefined : "noopener noreferrer"}
        aria-label={`${label}: ${title}`}
        className="absolute inset-0 w-full h-full group"
      >
        {thumb ? (
          <Image
            src={thumb}
            alt={title}
            fill
            priority={isPriority}
            fetchPriority={isPriority ? "high" : "auto"}
            quality={isPriority ? 80 : 70}
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ) : (
          <div className="w-full h-full bg-green-800" />
        )}
        <div className="absolute inset-0 flex items-end justify-center pb-4 bg-black/20 group-hover:bg-black/35 transition">
        <span className={`${isInternal ? "bg-yellow-400 text-green-900" : "bg-red-600 text-white"} text-xs md:text-sm font-bold px-4 py-2 rounded-full shadow-lg`}>
        {isInternal ? "" : "▶ "}{label}
          </span>
        </div>
      </a>
    );
  }

  function renderVideoThumbnail(
    thumb: string | null,
    title: string,
    onPlay: () => void,
    isPriority: boolean = false,
  ) {
    return (
      <button
        type="button"
        onClick={onPlay}
        aria-label={`প্লে করুন: ${title}`}
        className="absolute inset-0 w-full h-full group"
      >
        {thumb ? (
          <Image
            src={thumb}
            alt={title}
            fill
            priority={isPriority}
            fetchPriority={isPriority ? "high" : "auto"}
            quality={isPriority ? 80 : 70}
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
        ) : (
          <div className="w-full h-full bg-green-800" />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition">
          <div className="w-14 h-14 rounded-full bg-red-600 flex items-center justify-center text-white text-2xl shadow-lg">
            ▶
          </div>
        </div>
      </button>
    );
  }

  return (
    <div className="bg-green-50 pt-3 pb-1 px-4 px-3 md:px-6 pt-3 md:pt-5 pb-4 md:pb-6">
      <h1 className="sr-only">
        Farmer Kamol – কৃষক কমল | সিরাজগঞ্জের রায়গঞ্জ থেকে খাঁটি মধু, দেশি ঘি, সরিষার
        তেল ও চীন হাঁসের বাচ্চা, সরাসরি খামার থেকে আপনার দরজায়
      </h1>

      {/* ── PC LAYOUT ── */}
      <div className="hidden md:grid md:grid-cols-2 gap-4 h-[300px] max-w-7xl mx-auto">
        {/* বাম — ভিডিও (থাম্বনেইল ঘুরবে, ক্লিক করলে play হবে) */}
        <div className="relative isolate overflow-hidden rounded-3xl shadow-xl ring-1 ring-black/5 bg-green-900">
        {currentPcVideo ? (
            renderChannelLink(
              currentPcVideo.youtubeUrl,
              pcThumb,
              currentPcVideo.title || "চ্যানেল",
              pcVideoIndex === 0,
            )
          ) : pcEmbedUrl ? (
            pcPlaying ? (
              <iframe
                key={pcVideoIndex}
                ref={pcIframeRef}
                src={pcEmbedUrl}
                className="w-full h-full"
                allow="autoplay; encrypted-media"
                allowFullScreen
                scrolling="no"
                onLoad={(e) => startListening(e.currentTarget)}
              />
            ) : (
              renderVideoThumbnail(
                pcThumb,
                currentPcVideo?.title || "ভিডিও",
                () => setPcPlaying(true),
                pcVideoIndex === 0,
              )
            )
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-green-800">
              <p className="text-green-300 text-sm">কোনো ভিডিও লাইভ করা নেই</p>
            </div>
          )}
          {heroVideos.length > 1 && (
            <>
              <button
                onClick={pcPrevVideo}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-9 h-9 rounded-full flex items-center justify-center text-lg transition"
              >
                ‹
              </button>
              <button
                onClick={pcNextVideo}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-9 h-9 rounded-full flex items-center justify-center text-lg transition"
              >
                ›
              </button>
            </>
          )}
        </div>

        {/* ডান — ফিচার্ড প্রোডাক্ট (স্বাধীনভাবে চলবে, নিজের ‹ › সহ) */}
        <div className="relative isolate overflow-hidden rounded-3xl shadow-xl ring-1 ring-black/5 bg-green-900">
          {featuredProducts.length > 1 && (
            <div
              className="absolute bottom-3 left-4 z-10 flex items-center gap-1.5 drop-shadow"
              aria-hidden
            >
              {featuredProducts.map((item, i) => (
                <span
                  key={item.id}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    i === pcProductIndex % featuredProducts.length
                      ? "w-5 bg-white"
                      : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          )}
          {featuredProducts.length === 0 ? (
            <div className="w-full h-full flex items-center justify-center bg-green-800">
              <p className="text-green-300 text-sm">কোনো ফিচার্ড পণ্য নেই</p>
            </div>
          ) : (
            <HeroSlideStack
              count={featuredProducts.length}
              index={pcProductIndex}
              fadeMs={FADE_MS}
              renderSlide={(i) =>
                renderProductSlide(
                  featuredProducts[i],
                  featuredProducts[i].id,
                  "",
                  i === 0,
                )
              }
            />
          )}
          {featuredProducts.length > 1 && (
            <>
              <button
                onClick={pcPrevProduct}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-9 h-9 rounded-full flex items-center justify-center text-lg transition"
              >
                ‹
              </button>
              <button
                onClick={pcNextProduct}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-9 h-9 rounded-full flex items-center justify-center text-lg transition"
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── MOBILE LAYOUT — ভিডিও ও প্রোডাক্ট একই queue-তে, ‹ › দিয়ে পুরো queue-তে ঘোরা যাবে ── */}
      <div className="md:hidden">
      <div
          className="relative isolate overflow-hidden rounded-2xl shadow-lg ring-1 ring-black/5"
          style={{ paddingTop: "56.25%" }}
          onTouchStart={(e) => {
            touchStart.current = {
              x: e.touches[0].clientX,
              y: e.touches[0].clientY,
            };
          }}
          onTouchEnd={(e) => {
            const s = touchStart.current;
            touchStart.current = null;
            if (!s) return;
            const dx = e.changedTouches[0].clientX - s.x;
            const dy = e.changedTouches[0].clientY - s.y;
            if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
            if (dx < 0) mobileNext();
            else mobilePrev();
          }}
        >
          <CrossfadeSwap
            itemKey={safeMobileIndex}
            count={mobileTotal}
            skipPrev={mobilePlaying}
            fadeMs={FADE_MS}
          >
            {currentMobileItem?.kind === "video" &&
            currentMobileVideo ? (
              renderChannelLink(
                currentMobileVideo.youtubeUrl,
                mobileThumb,
                currentMobileVideo.title || "চ্যানেল",
                safeMobileIndex === 0,
              )
            ) : currentMobileItem?.kind === "video" && mobileEmbedUrl ? (
              mobilePlaying ? (
                <iframe
                  key={`m-${safeMobileIndex}`}
                  ref={mobileIframeRef}
                  src={mobileEmbedUrl}
                  className="absolute inset-0 w-full h-full"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                  scrolling="no"
                  onLoad={(e) => startListening(e.currentTarget)}
                />
              ) : (
                renderVideoThumbnail(
                  mobileThumb,
                  currentMobileVideo?.title || "ভিডিও",
                  () => setMobilePlaying(true),
                  safeMobileIndex === 0,
                )
              )
            ) : currentMobileItem?.kind === "product" &&
              featuredProducts[currentMobileItem.productIdx] ? (
              renderProductSlide(
                featuredProducts[currentMobileItem.productIdx],
                `m-${safeMobileIndex}`,
                "opacity-100",
                safeMobileIndex === 0,
              )
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-green-800">
                <p className="text-green-300 text-sm">কোনো কনটেন্ট নেই</p>
              </div>
            )}
          </CrossfadeSwap>
          {mobileTotal > 1 && (
            <div
              className="absolute bottom-2.5 left-3 z-10 flex items-center gap-1.5 drop-shadow"
              aria-hidden
            >
              {Array.from({ length: mobileTotal }).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-500 ${
                    i === safeMobileIndex ? "w-4 bg-white" : "w-1.5 bg-white/55"
                  }`}
                />
              ))}
            </div>
          )}
          {mobileTotal > 1 && (
            <>
              <button
                onClick={mobilePrev}
                className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ‹
              </button>
              <button
                onClick={mobileNext}
                className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-black/40 hover:bg-black/70 text-white w-8 h-8 rounded-full flex items-center justify-center transition"
              >
                ›
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
