"use client";
import { useEffect, useState } from "react";

type Coupon = {
  id: number;
  code: string;
  discountType: "PERCENTAGE" | "FIXED";
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number | null;
  usageLimit: number | null;
  usedCount: number;
  isActive: boolean;
  expiryDate: string | null;
};

const empty = {
  code: "",
  discountType: "FIXED",
  discountValue: "",
  minOrderAmount: "",
  maxDiscount: "",
  usageLimit: "",
  expiryDate: "",
};

const input =
  "w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    try {
      const res = await fetch("/api/admin/coupons");
      const data = await res.json();
      if (res.ok) setCoupons(data);
      else setError(data.error || "লোড করা যায়নি");
    } catch {
      setError("লোড করা যায়নি");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function send(url: string, init: RequestInit) {
    setError("");
    try {
      const res = await fetch(url, init);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "করা যায়নি");
        return false;
      }
      await load();
      return true;
    } catch {
      setError("সার্ভার সমস্যা, আবার চেষ্টা করুন");
      return false;
    }
  }

  async function create() {
    setSaving(true);
    const ok = await send("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (ok) setForm(empty);
    setSaving(false);
  }

  const field = (
    key: keyof typeof empty,
    label: string,
    type = "number",
  ) => (
    <label className="block text-xs font-semibold text-gray-600">
      {label}
      <input
        type={type}
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className={`${input} mt-1 text-sm text-black`}
      />
    </label>
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-green-800 mb-4">কুপন</h1>
      {error && (
        <p className="text-red-600 text-sm mb-3 bg-red-50 p-3 rounded-lg">
          {error}
        </p>
      )}

      <div className="bg-white rounded-xl shadow p-4 mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {field("code", "কোড (যেমন KAMOL50)", "text")}
        <label className="block text-xs font-semibold text-gray-600">
          ছাড়ের ধরন
          <select
            value={form.discountType}
            onChange={(e) =>
              setForm({ ...form, discountType: e.target.value })
            }
            className={`${input} mt-1 text-sm text-black`}
          >
            <option value="FIXED">টাকা (৳)</option>
            <option value="PERCENTAGE">শতাংশ (%)</option>
          </select>
        </label>
        {field("discountValue", "ছাড়ের পরিমাণ")}
        {field("minOrderAmount", "ন্যূনতম পণ্যমূল্য (খালি = নেই)")}
        {form.discountType === "PERCENTAGE" &&
          field("maxDiscount", "সর্বোচ্চ ছাড় ৳ (খালি = নেই)")}
        {field("usageLimit", "মোট কতবার ব্যবহার (খালি = সীমা নেই)")}
        {field("expiryDate", "শেষ তারিখ (খালি = নেই)", "date")}
        <button
          onClick={create}
          disabled={saving}
          className="sm:col-span-2 bg-green-700 text-white font-bold py-2.5 rounded-lg disabled:opacity-50"
        >
          {saving ? "সেভ হচ্ছে..." : "কুপন বানান"}
        </button>
      </div>

      <div className="space-y-3">
        {coupons.length === 0 && (
          <p className="text-gray-500 text-sm">এখনো কোনো কুপন নেই।</p>
        )}
        {coupons.map((c) => (
          <div
            key={c.id}
            className="bg-white rounded-xl shadow p-4 flex items-center justify-between gap-3"
          >
            <div className="text-sm text-gray-700">
              <p className="font-bold text-base text-black">
                {c.code}{" "}
                <span className="text-green-700">
                  {c.discountType === "FIXED"
                    ? `৳${c.discountValue}`
                    : `${c.discountValue}%`}
                </span>
              </p>
              <p className="text-xs">
                ন্যূনতম ৳{c.minOrderAmount}
                {c.maxDiscount ? ` · সর্বোচ্চ ৳${c.maxDiscount}` : ""} ·
                ব্যবহার {c.usedCount}
                {c.usageLimit ? `/${c.usageLimit}` : ""}
                {c.expiryDate
                  ? ` · শেষ ${new Date(c.expiryDate).toLocaleDateString("bn-BD", { timeZone: "Asia/Dhaka" })}`
                  : ""}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                onClick={() =>
                  send("/api/admin/coupons", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
                  })
                }
                className={`text-xs font-bold px-3 py-1.5 rounded-lg ${c.isActive ? "bg-green-600 text-white" : "bg-gray-200 text-gray-700"}`}
              >
                {c.isActive ? "চালু" : "বন্ধ"}
              </button>
              {c.usedCount === 0 && (
                <button
                  onClick={() =>
                    send(`/api/admin/coupons?id=${c.id}`, { method: "DELETE" })
                  }
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-red-50 text-red-600"
                >
                  ডিলিট
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}