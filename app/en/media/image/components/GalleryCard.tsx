"use client";
import { useBackToClose } from "@/app/components/useBackToClose";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";

type GalleryImage = {
  id: number;
  imageUrl: string;
};
type GalleryItem = {
  id: number;
  title: string;
  titleEn: string | null;
  slug: string;
  slugEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  images: GalleryImage[];
};

export default function GalleryCard({ item }: { item: GalleryItem }) {
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  useBackToClose(open, () => setOpen(false));
  const touchX = useRef<number | null>(null);
  const total = item.images.length;
  const displayTitle = item.titleEn || item.title;
  const displayDescription = item.descriptionEn || item.description;

  function prev(e?: React.SyntheticEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    setIndex((i) => (i === 0 ? total - 1 : i - 1));
  }
  function next(e?: React.SyntheticEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    setIndex((i) => (i === total - 1 ? 0 : i + 1));
  }

  // While the popup is open: Esc closes, ← → change photo, page scroll is locked
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
      if (total > 1 && e.key === "ArrowLeft") {
        setIndex((i) => (i === 0 ? total - 1 : i - 1));
      }
      if (total > 1 && e.key === "ArrowRight") {
        setIndex((i) => (i === total - 1 ? 0 : i + 1));
      }
    }
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, total]);

  return (
    <div className="bg-white rounded-xl shadow group overflow-hidden flex flex-col">
      {/* Card image — click opens the popup */}
      <div
        role="button"
        tabIndex={0}
        aria-label={`${displayTitle} — view larger`}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
        }}
        className="relative w-full aspect-[4/3] overflow-hidden max-h-60 cursor-zoom-in"
      >
        <Image
          src={item.images[index].imageUrl}
          alt={`${displayTitle} - Photo ${index + 1}`}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-110"
          sizes="(max-width: 600px) 50vw, 33vw"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition hidden md:flex"
              aria-label="Previous image"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={next}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white items-center justify-center opacity-0 group-hover:opacity-100 transition hidden md:flex"
              aria-label="Next image"
            >
              ›
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {item.images.map((_, i) => (
                <span
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full ${i === index ? "bg-white" : "bg-white/50"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Card text — always 2 lines, card never grows */}
      <div className="p-3 flex-1">
        <p className="font-bold text-gray-800 text-sm md:text-base">
          {displayTitle}
        </p>
        {displayDescription && (
          <>
            <p
              className="rich-content text-gray-500 text-xs md:text-sm mt-1 whitespace-pre-line line-clamp-2"
              dangerouslySetInnerHTML={{ __html: displayDescription as string }}
            />
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="text-green-700 text-xs font-bold mt-1"
            >
              See more
            </button>
          </>
        )}
      </div>

      {/* Popup */}
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] bg-black/75 flex items-center justify-center p-3"
            onClick={() => setOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={displayTitle}
          >
            <div
              className="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="absolute top-2 right-2 z-20 w-10 h-10 rounded-full bg-black/70 hover:bg-black text-white text-2xl leading-none flex items-center justify-center shadow-lg"
              >
                ×
              </button>

              <div
                className="relative w-full h-[42vh] md:h-[55vh] bg-black shrink-0"
                onTouchStart={(e) => {
                  touchX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchX.current === null || total < 2) return;
                  const dx = e.changedTouches[0].clientX - touchX.current;
                  touchX.current = null;
                  if (dx > 50) prev();
                  else if (dx < -50) next();
                }}
              >
                <Image
                  src={item.images[index].imageUrl}
                  alt={`${displayTitle} - Photo ${index + 1}`}
                  fill
                  className="object-contain"
                  sizes="(max-width: 768px) 100vw, 768px"
                />
                {total > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={prev}
                      aria-label="Previous image"
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white text-2xl flex items-center justify-center"
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      onClick={next}
                      aria-label="Next image"
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/70 text-white text-2xl flex items-center justify-center"
                    >
                      ›
                    </button>
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                      {item.images.map((_, i) => (
                        <span
                          key={i}
                          className={`w-2 h-2 rounded-full ${i === index ? "bg-white" : "bg-white/50"}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="p-4 overflow-y-auto">
                <h2 className="font-bold text-green-800 text-lg">{displayTitle}</h2>
                {displayDescription && (
                  <p
                    className="rich-content text-gray-700 text-sm md:text-base mt-2 whitespace-pre-line"
                    dangerouslySetInnerHTML={{
                      __html: displayDescription as string,
                    }}
                  />
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
