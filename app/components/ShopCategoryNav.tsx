"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Item = { id: string; label: string };
type Crumb = { label: string; href?: string };

// শপ পেজের উপরের অংশ
//  - মোবাইল: "হোম > শপ" স্ক্রলে সরে যায়; শুধু পাতলা চিপ সারি আটকে থাকে
//  - PC: "হোম > শপ" + চিপ এক লাইনে, পুরোটা আটকে থাকে
//
// ✏️ উপরের ফাঁক: "h-4 md:h-2" (মোবাইল / PC)। লেখা নেভবারের নিচে ঢাকা পড়লে সংখ্যা বাড়াও
// ✏️ নেভবারের নিচে কতটা নামবে: "top-[72px]"
// ✏️ বারের উচ্চতা: "py-1.5" (মোবাইল) / "md:py-1" (PC)
// ✏️ সক্রিয় চিপের রঙ: "bg-green-800 text-white border-green-800"
export default function ShopCategoryNav({
  crumbs,
  items,
}: {
  crumbs: Crumb[];
  items: Item[];
}) {
  const hasChips = items.length > 1;
  const [active, setActive] = useState(items[0]?.id ?? "");
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasChips) return;
    function onScroll() {
      let current = items[0].id;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= 180) current = it.id;
      }
      setActive(current);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items, hasChips]);

  // সক্রিয় চিপ সারির মাঝখানে নিয়ে আসা
  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!row || !chip) return;
    row.scrollTo({
      left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2,
      behavior: "smooth",
    });
  }, [active]);

  function go(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const crumbList = (
    <ol className="flex items-center gap-1 text-sm md:text-lg shrink-0">
      {crumbs.map((c, i) => {
        const isLast = i === crumbs.length - 1;
        return (
          <li key={i} className="flex items-center gap-1">
            {c.href && !isLast ? (
              <Link
                href={c.href}
                className="text-green-700 hover:underline font-medium"
              >
                {c.label}
              </Link>
            ) : (
              <span className={isLast ? "text-gray-500" : "text-green-700 font-medium"}>
                {c.label}
              </span>
            )}
            {!isLast && <span className="text-gray-500 mx-0.5">{">"}</span>}
          </li>
        );
      })}
    </ol>
  );

  return (
    <>
      <div className="bg-green-50 h-4 md:h-2" aria-hidden />

      {/* মোবাইলে (আর চিপ না থাকলে সব জায়গায়) সাধারণ লাইন, আটকায় না */}
      <div className={`bg-green-50 px-2 pb-1 ${hasChips ? "md:hidden" : ""}`}>
        <div className="max-w-7xl mx-auto">{crumbList}</div>
      </div>

      {hasChips && (
        <nav className="sticky top-[72px] z-40 bg-green-50 shadow-sm px-2 py-1.5 md:py-1">
          <div className="max-w-7xl mx-auto flex items-center md:gap-4">
            <div className="hidden md:block">{crumbList}</div>
            <div
              ref={rowRef}
              className="relative flex gap-1.5 overflow-x-auto [scrollbar-width:none] min-w-0 md:ml-auto"
            >
              {items.map((item) => (
                <a
                  key={item.id}
                  data-id={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => go(e, item.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full border text-[12px] md:text-sm font-bold px-3 py-0.5 md:py-0.5 active:scale-95 transition ${
                    active === item.id
                      ? "bg-green-800 text-white border-green-800"
                      : "bg-white text-green-800 border-green-600 hover:bg-green-100"
                  }`}
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>
        </nav>
      )}
    </>
  );
}

// ক্যাটাগরির মাথার পাতলা ব্যানার (১-৩ ছবি, ৪ সেকেন্ডে বদলায়)
// ✏️ উচ্চতা: "h-28 md:h-44" (মোবাইল / PC)   ✏️ বদলানোর সময়: 4000 (মিলিসেকেন্ড)
export function CategoryBanner({
  images,
  text,
  link,
  linkLabel,
  alt,
}: {
  images: string[];
  text: string;
  link: string;
  linkLabel: string;
  alt: string;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % images.length), 4000);
    return () => clearInterval(t);
  }, [images.length]);

  if (images.length === 0 && !text) return null;

  return (
    <div className="relative overflow-hidden rounded-xl h-28 md:h-56 mb-3 bg-gradient-to-r from-green-700 to-green-500">
      {images.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt={alt}
          loading={i === 0 ? "eager" : "lazy"}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            i === idx ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-2.5 md:p-4">
        {text ? (
          <p className="text-white font-bold text-sm md:text-xl leading-snug drop-shadow">
            {text}
          </p>
        ) : (
          <span />
        )}
        {link && (
          <Link
            href={link}
            className="shrink-0 rounded-full bg-white/95 text-green-800 text-xs md:text-sm font-bold px-3 py-1 hover:bg-yellow-300 transition"
          >
            {linkLabel}
          </Link>
        )}
      </div>
      {images.length > 1 && (
        <div className="absolute top-2 right-2 flex gap-1">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${i === idx ? "bg-white" : "bg-white/50"}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}