"use client";
import { useBackToClose } from "@/app/components/useBackToClose";
import { useEffect, useRef } from "react";
import Image from "next/image";

export type LightboxImage = { src: string; alt: string };

export default function ImageLightbox({
  images,
  index,
  onIndexChange,
  onClose,
  locale = "bn",
}: {
  images: LightboxImage[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
  locale?: "bn" | "en";
}) {
  const isEn = locale === "en";
  const count = images.length;
  const startX = useRef<number | null>(null);
  const current = images[index] ?? images[0];
  useBackToClose(true, onClose);

  const prev = () => onIndexChange((index - 1 + count) % count);
  const next = () => onIndexChange((index + 1) % count);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && count > 1)
        onIndexChange((index - 1 + count) % count);
      else if (e.key === "ArrowRight" && count > 1)
        onIndexChange((index + 1) % count);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [index, count, onClose, onIndexChange]);

  function onTouchStart(e: React.TouchEvent) {
    startX.current = e.touches[0].clientX;
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (startX.current === null) return;
    const dx = e.changedTouches[0].clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 50 && count > 1) {
      if (dx < 0) next();
      else prev();
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        className="absolute top-3 right-3 z-20 w-10 h-10 rounded-full bg-white/15 text-white text-2xl leading-none flex items-center justify-center hover:bg-white/25"
        aria-label={isEn ? "Close" : "বন্ধ করুন"}
      >
        ×
      </button>
      {count > 1 && (
        <span className="absolute top-4 left-4 z-20 text-white/80 text-sm font-semibold">
          {index + 1} / {count}
        </span>
      )}
      {count > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            prev();
          }}
          className="absolute left-2 md:left-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/15 text-white text-3xl leading-none flex items-center justify-center hover:bg-white/25"
          aria-label={isEn ? "Previous image" : "আগের ছবি"}
        >
          ‹
        </button>
      )}
      <div
        className="relative w-full h-full max-w-5xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <Image
          key={current.src}
          src={current.src}
          alt={current.alt}
          fill
          sizes="100vw"
          className="object-contain"
        />
      </div>
      {count > 1 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            next();
          }}
          className="absolute right-2 md:right-6 top-1/2 -translate-y-1/2 z-20 w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/15 text-white text-3xl leading-none flex items-center justify-center hover:bg-white/25"
          aria-label={isEn ? "Next image" : "পরের ছবি"}
        >
          ›
        </button>
      )}
    </div>
  );
}