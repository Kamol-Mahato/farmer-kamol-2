"use client";
import { useState } from "react";
import Image from "next/image";
import ImageLightbox from "./ImageLightbox";

export default function LandingGallery({
  items,
  locale = "bn",
}: {
  items: { src: string; alt: string }[];
  locale?: "bn" | "en";
}) {
  const [open, setOpen] = useState<number | null>(null);
  const isEn = locale === "en";

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {items.map((g, i) => (
          <button
            key={g.src}
            type="button"
            onClick={() => setOpen(i)}
            aria-label={isEn ? "View full screen" : "ফুলস্ক্রিনে দেখুন"}
            className="relative aspect-[4/3] overflow-hidden rounded-lg cursor-zoom-in"
          >
            <Image
              src={g.src}
              alt={g.alt}
              fill
              sizes="(max-width: 768px) 50vw, 33vw"
              className="object-cover"
              loading="lazy"
            />
          </button>
        ))}
      </div>
      {open !== null && (
        <ImageLightbox
          images={items}
          index={open}
          onIndexChange={setOpen}
          onClose={() => setOpen(null)}
          locale={locale}
        />
      )}
    </>
  );
}