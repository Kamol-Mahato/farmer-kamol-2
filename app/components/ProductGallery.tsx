"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import ImageLightbox from "./ImageLightbox";

export default function ProductGallery({
  images,
  name,
  isOutOfStock = false,
  outOfStockLabel = "স্টক নেই",
  locale = "bn",
}: {
  images: string[];
  name: string;
  isOutOfStock?: boolean;
  outOfStockLabel?: string;
  locale?: "bn" | "en";
}) {
  const isEn = locale === "en";
  const list = images.length > 0 ? images : ["/placeholder.jpg"];
  const count = list.length;
  const [idx, setIdx] = useState(0);
  const [open, setOpen] = useState(false);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  const go = (n: number) => setIdx(((n % count) + count) % count);

  function onTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
    swiped.current = false;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (startX.current === null) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40 && count > 1) {
      swiped.current = true;
      go(dx < 0 ? idx + 1 : idx - 1);
    }
  }
  function onMainClick() {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    setOpen(true);
  }

  return (
    <div>
      <div className="flex gap-2">
      {count > 1 && (
        <div className="relative w-12 md:w-16 flex-shrink-0">
          <div className="absolute inset-0 flex flex-col overflow-y-auto">
            <div className="my-auto flex flex-col gap-2">
              {list.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`${isEn ? "Image" : "ছবি"} ${i + 1}`}
                  className={`relative w-12 h-12 md:w-16 md:h-16 rounded-lg overflow-hidden flex-shrink-0 border-2 transition ${
                    i === idx ? "border-green-600" : "border-gray-200"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${name} ${i + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <div
        className="group relative aspect-square flex-1 min-w-0 rounded-2xl bg-gray-50 overflow-hidden cursor-zoom-in"
        onClick={onMainClick}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        role="button"
        aria-label={isEn ? "View full screen" : "ফুলস্ক্রিনে দেখুন"}
      >
        <Image
          key={list[idx]}
          src={list[idx]}
          alt={count > 1 ? `${name} ${idx + 1}` : name}
          fill
          priority
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover"
        />
        {isOutOfStock && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center pointer-events-none">
            <span className="bg-red-500 text-white px-4 py-2 rounded-full text-sm font-bold">
              {outOfStockLabel}
            </span>
          </div>
        )}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(idx - 1);
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white text-2xl leading-none items-center justify-center opacity-0 group-hover:opacity-100 transition hidden md:flex"
              aria-label={isEn ? "Previous image" : "আগের ছবি"}
            >
              ‹
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                go(idx + 1);
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/40 text-white text-2xl leading-none items-center justify-center opacity-0 group-hover:opacity-100 transition hidden md:flex"
              aria-label={isEn ? "Next image" : "পরের ছবি"}
            >
              ›
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-none">
              {list.map((_, i) => (
                <span
                  key={i}
                  className={`w-2 h-2 rounded-full ${i === idx ? "bg-white" : "bg-white/50"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
      </div>
      {open && (
        <ImageLightbox
          images={list.map((src, i) => ({ src, alt: `${name} ${i + 1}` }))}
          index={idx}
          onIndexChange={setIdx}
          onClose={() => setOpen(false)}
          locale={locale}
        />
      )}
    </div>
  );
}