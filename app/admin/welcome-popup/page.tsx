"use client";
import { useState, useEffect } from "react";
import {
  emptyWelcomePopup,
  type WelcomePopupData,
  type PopupLangData,
} from "@/lib/welcomePopup";

type Lang = "bn" | "en";

const SECTIONS: { key: Lang; title: string; hint: string }[] = [
  {
    key: "bn",
    title: "বাংলা পেজের জন্য",
    hint: "বাংলা হোম পেজে এটা দেখাবে।",
  },
  {
    key: "en",
    title: "ইংরেজি (English) পেজের জন্য",
    hint: "ছবি ও লেখা দুটোই ফাঁকা রাখলে ইংরেজি পেজেও বাংলাটাই দেখাবে।",
  },
];

export default function AdminWelcomePopupPage() {
  const [data, setData] = useState<WelcomePopupData>(emptyWelcomePopup());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<Lang | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/admin/welcome-popup");
        const json = await res.json();
        if (res.ok) setData(json);
        else setError(json.error || "লোড করা যায়নি");
      } catch {
        setError("লোড করা যায়নি");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function setLang(lang: Lang, patch: Partial<PopupLangData>) {
    setSuccess(false);
    setData((d) => ({ ...d, [lang]: { ...d[lang], ...patch } }));
  }

  async function handleUpload(lang: Lang, file: File | undefined) {
    if (!file) return;
    setUploading(lang);
    setError("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("name", `welcome-popup-${lang}`);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (res.ok) setLang(lang, { image: json.imageUrl });
      else setError(json.error || "ছবি আপলোড হয়নি");
    } catch {
      setError("ছবি আপলোড হয়নি");
    } finally {
      setUploading(null);
    }
  }

  async function handleSave() {
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const res = await fetch("/api/admin/welcome-popup", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (res.ok) {
        setData(json);
        setSuccess(true);
      } else {
        setError(json.error || "সংরক্ষণ করা যায়নি");
      }
    } catch {
      setError("সংরক্ষণ করা যায়নি");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="p-4 text-gray-600">লোড হচ্ছে...</p>;

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-xl font-bold text-green-800 mb-1">
        স্বাগতম / অফার পপআপ
      </h1>
      <p className="text-sm text-gray-600 mb-4">
        হোম পেজে ঢুকলে যে পপআপ আসে তার ছবি, লেখা ও লিংক এখান থেকে বদলান।
        বন্ধ থাকলে বা ছবি ও লেখা দুটোই ফাঁকা থাকলে আগের সাধারণ শুভেচ্ছা
        দেখাবে।
        {data.updatedAt && (
          <>
            {" "}
            সর্বশেষ আপডেট:{" "}
            {new Date(data.updatedAt).toLocaleString("bn-BD", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </>
        )}
      </p>

      <div className="border border-green-200 rounded-xl p-3 bg-green-50 mb-4 space-y-3">
        <label className="flex items-center gap-2 font-semibold text-green-900">
          <input
            type="checkbox"
            checked={data.enabled}
            onChange={(e) => {
              setSuccess(false);
              setData((d) => ({ ...d, enabled: e.target.checked }));
            }}
            className="w-5 h-5"
          />
          কাস্টম পপআপ চালু
        </label>

        <div className="text-sm text-gray-800 space-y-2">
          <p className="font-semibold">কখন দেখাবে</p>
          <label className="flex items-start gap-2">
            <input
              type="radio"
              name="mode"
              checked={data.mode === "OFFER"}
              onChange={() => {
                setSuccess(false);
                setData((d) => ({ ...d, mode: "OFFER" }));
              }}
              className="mt-1"
            />
            <span>
              <b>অফার:</b> কেউ সাইটে নতুন করে ঢুকলেই দেখাবে (ট্যাব বন্ধ করে
              আবার ঢুকলেও)। একই ভিজিটে হোমে বারবার ফিরলে আবার আসবে না।
            </span>
          </label>
          <label className="flex items-start gap-2">
            <input
              type="radio"
              name="mode"
              checked={data.mode === "GREETING"}
              onChange={() => {
                setSuccess(false);
                setData((d) => ({ ...d, mode: "GREETING" }));
              }}
              className="mt-1"
            />
            <span>
              <b>শুভেচ্ছা:</b> একজনকে ১২ ঘণ্টায় একবার দেখাবে।
            </span>
          </label>
        </div>
      </div>

      <div className="space-y-4">
        {SECTIONS.map((s) => {
          const v = data[s.key];
          return (
            <div
              key={s.key}
              className="border border-green-200 rounded-xl p-3 bg-white"
            >
              <h2 className="font-bold text-green-900">{s.title}</h2>
              <p className="text-xs text-gray-500 mb-3">{s.hint}</p>

              <div className="mb-3">
                <p className="text-sm text-gray-700 mb-1">
                  ছবি (সুপারিশ: ১০৮০×১৩৫০ বা ১০৮০×১০৮০)
                </p>
                {v.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={v.image}
                    alt="পপআপের ছবি"
                    className="max-h-64 rounded-lg border mb-2"
                  />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploading === s.key}
                    onChange={(e) => {
                      handleUpload(s.key, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                    className="text-sm"
                  />
                  {uploading === s.key && (
                    <span className="text-sm text-gray-600">
                      আপলোড হচ্ছে...
                    </span>
                  )}
                  {v.image && (
                    <button
                      type="button"
                      onClick={() => setLang(s.key, { image: "" })}
                      className="text-sm text-red-600 underline"
                    >
                      ছবি সরান
                    </button>
                  )}
                </div>
              </div>

              <label className="block text-sm text-gray-700 mb-3">
                লেখা (ছবির সাথে বা শুধু লেখাও চলবে)
                <textarea
                  value={v.text}
                  onChange={(e) => setLang(s.key, { text: e.target.value })}
                  rows={4}
                  maxLength={600}
                  className="mt-1 w-full border rounded-lg px-2 py-1.5"
                  placeholder="যেমন: কম্বো অফার চলছে! এখনই অর্ডার করুন।"
                />
              </label>

              <label className="block text-sm text-gray-700">
                ক্লিক করলে যে লিংকে যাবে
                <input
                  type="text"
                  value={v.link}
                  onChange={(e) => setLang(s.key, { link: e.target.value })}
                  className="mt-1 w-full border rounded-lg px-2 py-1.5"
                  placeholder="/natural-honey অথবা YouTube বা যেকোনো লিংক"
                />
              </label>
              <p className="text-xs text-gray-500 mt-1">
                সাইটের ভেতরের পেজ হলে / দিয়ে শুরু (যেমন /shop)। বাইরের
                লিংক, YouTube, WhatsApp যেকোনো লিংক চলবে। ফাঁকা রাখলে ক্লিক
                করলে কিছু হবে না।
              </p>
            </div>
          );
        })}
      </div>

      {error && <p className="mt-3 text-red-600 text-sm">{error}</p>}
      {success && (
        <p className="mt-3 text-green-700 text-sm">
          সেভ হয়েছে। হোম পেজে সঙ্গে সঙ্গে বদলে যাবে।
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || uploading !== null}
        className="mt-4 bg-green-700 hover:bg-green-800 text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-60"
      >
        {saving ? "সেভ হচ্ছে..." : "সেভ করুন"}
      </button>
    </div>
  );
}