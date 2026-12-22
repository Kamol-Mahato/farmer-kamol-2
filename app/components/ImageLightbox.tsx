"use client";
import { useBackToClose } from "@/app/components/useBackToClose";
import { useEffect, useRef, useState } from "react";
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
      >
        <ZoomableImage
          key={current.src}
          src={current.src}
          alt={current.alt}
          onSwipe={(dir) => {
            if (count < 2) return;
            if (dir > 0) next();
            else prev();
          }}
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

// জুম: মোবাইলে দুই আঙুল / ডাবল ট্যাপ, পিসিতে ক্লিক; জুম অবস্থায় টেনে সরানো যায়
function ZoomableImage({
  src,
  alt,
  onSwipe,
}: {
  src: string;
  alt: string;
  onSwipe: (dir: 1 | -1) => void;
}) {
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef({ x: 0, y: 0 });
  const moved = useRef(false);
  const multi = useRef(false);
  const lastTap = useRef(0);

  // (px, py) বিন্দু স্থির রেখে ratio গুণ জুম, সাথে (dx, dy) সরানো
  function change(
    box: DOMRect,
    px: number,
    py: number,
    ratio: number,
    dx = 0,
    dy = 0,
  ) {
    const cx = px - box.left - box.width / 2;
    const cy = py - box.top - box.height / 2;
    setView((v) => {
      const ns = Math.min(4, Math.max(1, v.s * ratio));
      const k = ns / v.s;
      const maxX = ((ns - 1) * box.width) / 2;
      const maxY = ((ns - 1) * box.height) / 2;
      const x = cx - (cx - v.x) * k + dx;
      const y = cy - (cy - v.y) * k + dy;
      return {
        s: ns,
        x: Math.min(maxX, Math.max(-maxX, x)),
        y: Math.min(maxY, Math.max(-maxY, y)),
      };
    });
  }

  function onPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      start.current = { x: e.clientX, y: e.clientY };
      moved.current = false;
      multi.current = false;
    } else {
      multi.current = true;
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    const old = pointers.current.get(e.pointerId);
    if (!old) return;
    const now = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, now);
    const box = e.currentTarget.getBoundingClientRect();

    if (pointers.current.size === 2) {
      const other = [...pointers.current].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(now.x - other.x, now.y - other.y);
      if (before > 0) {
        change(
          box,
          (old.x + other.x) / 2,
          (old.y + other.y) / 2,
          after / before,
          (now.x - old.x) / 2,
          (now.y - old.y) / 2,
        );
      }
      return;
    }

    if (Math.hypot(now.x - start.current.x, now.y - start.current.y) > 8) {
      moved.current = true;
    }
    if (view.s > 1) {
      change(box, now.x, now.y, 1, now.x - old.x, now.y - old.y);
    }
  }

  function onPointerUp(e: React.PointerEvent) {
    if (!pointers.current.delete(e.pointerId)) return;
    if (pointers.current.size > 0 || multi.current) return;

    if (moved.current) {
      const dx = e.clientX - start.current.x;
      if (view.s === 1 && e.pointerType !== "mouse" && Math.abs(dx) > 50) {
        onSwipe(dx < 0 ? 1 : -1);
      }
      return;
    }

    if (e.pointerType !== "mouse") {
      const isDouble = e.timeStamp - lastTap.current < 300;
      lastTap.current = isDouble ? 0 : e.timeStamp;
      if (!isDouble) return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    if (view.s > 1) setView({ s: 1, x: 0, y: 0 });
    else change(box, e.clientX, e.clientY, 2.5);
  }

  return (
    <div
      className={`absolute inset-0 overflow-hidden touch-none select-none ${
        view.s > 1 ? "cursor-grab" : "cursor-zoom-in"
      }`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
    >
      <div
        className="absolute inset-0"
        style={{
          transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})`,
        }}
      >
        <Image
          src={src}
          alt={alt}
          fill
          sizes={view.s > 1 ? "250vw" : "100vw"}
          className="object-contain"
          draggable={false}
        />
      </div>
    </div>
  );
}
