"use client";
import { useEffect, useState } from "react";

export type AppliedCoupon = { code: string; discount: number };

type Props = {
  items: { productId: number; quantity: number; sizeId: number | null }[];
  phone: string;
  onChange: (coupon: AppliedCoupon | null) => void;
  en?: boolean;
};

// কুপন চালু থাকলেই কেবল অর্ডার/কার্ট পেজে দেখায়
export default function CouponBox({ items, phone, onChange, en = false }: Props) {
  const [show, setShow] = useState(false);
  const [input, setInput] = useState("");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);

  const itemsKey = JSON.stringify(items);
  // পুরো নম্বর লেখা হলেই কেবল পাঠানো হয়
  const fullPhone = /^01\d{9}$/.test(phone) ? phone : "";

  useEffect(() => {
    fetch("/api/coupons/check")
      .then((r) => r.json())
      .then((d) => setShow(Boolean(d.available)))
      .catch(() => {});
  }, []);

  // কোড, পণ্য, পরিমাণ বা নম্বর বদলালে ছাড় আবার যাচাই হয়
  useEffect(() => {
    if (!code) return;
    let stale = false;
    const done = (result: AppliedCoupon | null, message: string) => {
      if (stale) return;
      setApplied(result);
      setError(message);
      onChange(result);
    };
    fetch("/api/coupons/check", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(en ? { "x-locale": "en" } : {}),
      },
      body: JSON.stringify({ code, items: JSON.parse(itemsKey), phone: fullPhone }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (res.ok) done({ code: data.code, discount: data.discount }, "");
        else done(null, data.error);
      })
      .catch(() => done(null, en ? "Something went wrong" : "সমস্যা হয়েছে"));
    return () => {
      stale = true;
    };
  }, [code, itemsKey, fullPhone, tries, en, onChange]);

  function apply() {
    const value = input.trim().toUpperCase();
    if (!value) return;
    setCode(value);
    setTries((n) => n + 1);
  }

  function remove() {
    setCode("");
    setInput("");
    setApplied(null);
    setError("");
    onChange(null);
  }

  if (!show) return null;

  return (
    <div className="border border-dashed border-green-300 bg-green-50 rounded-lg p-3 text-sm">
      {applied ? (
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-green-700">
            {applied.code} — {en ? "you save" : "ছাড়"} ৳ {applied.discount}
          </span>
          <button type="button" onClick={remove} className="text-red-600 font-bold text-xs">
            {en ? "Remove" : "সরান"}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault(); // Enter চাপলে যেন অর্ডার সাবমিট না হয়
                apply();
              }
            }}
            placeholder={en ? "Coupon code" : "কুপন কোড"}
            className="flex-1 min-w-0 border border-gray-300 bg-white rounded-lg px-3 py-2 text-black uppercase"
          />
          <button type="button" onClick={apply} className="bg-green-700 text-white font-bold px-4 rounded-lg">
            {en ? "Apply" : "প্রয়োগ"}
          </button>
        </div>
      )}
      {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
    </div>
  );
}