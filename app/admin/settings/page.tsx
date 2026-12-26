"use client";
import { siteConfig } from "@/lib/siteConfig";
import { useState, useEffect } from "react";

type Settings = {
  enableOtpForGuest: boolean;
  defaultLanguage: string;
  heroYoutubeUrl: string;
  youtubeChannelUrl: string;
  facebookPageUrl: string;
  maskCustomerData: boolean;
  disableLiveCourierAPI: boolean;
  paperSizeMode: string;
  invoicePrefix: string;
  useFreeWhatsAppOnly: boolean;
  useGoogleSMTP: boolean;
  minAmountForPaidSMS: number;
  strictTxnUniqueCheck: boolean;
  autoAdjustPrice: boolean;
  qrCodeDestination: string;
  enableReviews: boolean;
  enableCoupons: boolean;
  enableWishlist: boolean;
  enablePaymentGateway: boolean;
  enableInvestmentProgram: boolean;
  notifyAllOrdersTelegram: boolean;
  ordersEnabled: boolean;
  farmCowCount: number | null;
  farmDuckCount: number | null;
  farmGoatCount: number | null;
  farmLandBigha: number | null;
  farmLocation: string | null;
  farmLocationEn: string | null;
};

// ✅ একটা টগল সুইচ — ক্লিক করলেই সাথে সাথে সেভ হয়ে যাবে (notification on/off-এর মতো)
function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
  comingSoon,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
  comingSoon?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-gray-100 last:border-0">
      <div>
        <p className="font-bold text-sm text-gray-800 flex items-center gap-2">
          {label}
          {comingSoon && (
            <span className="text-[10px] bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full font-semibold">
              ⏸️ পরে
            </span>
          )}
        </p>
        <p className="text-xs text-gray-400 mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        disabled={disabled}
        className={`shrink-0 w-12 h-7 rounded-full transition relative disabled:opacity-50 ${
          checked ? "bg-green-600" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

export default function AdminSystemSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingField, setSavingField] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function fetchSettings() {
    try {
      const res = await fetch("/api/admin/settings/system");
      const data = await res.json();
      if (res.ok) {
        setSettings(data);
      } else {
        setError(data.error || "লোড করা যায়নি");
      }
    } catch {
      setError("লোড করা যায়নি");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
  }, []);

  // ✅ যেকোনো একটা ফিল্ড বদলালেই সাথে সাথে সেভ — টগলের জন্য (auto-save)
  async function updateField(
    field: keyof Settings,
    value: boolean | string | number,
  ) {
    if (!settings) return;
    const prev = settings;
    setSettings({ ...settings, [field]: value }); // optimistic update
    setSavingField(field);
    setError("");
    setSuccess("");
    try {
      const res = await fetch("/api/admin/settings/system", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSettings(prev); // rollback
        setError(data.error || "সংরক্ষণ করা যায়নি");
        return;
      }
      setSettings(data);
      setSuccess("✅ সংরক্ষণ হয়েছে");
      setTimeout(() => setSuccess(""), 2000);
    } catch {
      setSettings(prev); // rollback
      setError("সংরক্ষণ করা যায়নি");
    } finally {
      setSavingField(null);
    }
  }

  if (loading || !settings)
    return <div className="text-center py-20 text-gray-500">লোড হচ্ছে...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-green-800 mb-2">
        সিস্টেম কন্ট্রোল সেন্টার
      </h1>
      <p className="text-sm text-gray-400 mb-8">
        সাইটের বড় ফিচারগুলো এখান থেকে চালু/বন্ধ করা যাবে
      </p>

      {error && (
        <p className="text-red-500 text-sm mb-4 bg-red-50 p-3 rounded-lg">
          {error}
        </p>
      )}
      {success && (
        <p className="text-green-600 text-sm mb-4 font-semibold">{success}</p>
      )}

      {/* গ্রুপ ১ — চালু ফিচার */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-bold text-green-700 mb-3">সাধারণ সেটিংস</h2>
        <ToggleRow
          label="অর্ডার নেওয়া চালু"
          description="ফেক অর্ডারের আক্রমণ হলে অফ করুন। অফ থাকলে সাইট খোলা থাকবে, কিন্তু কার্ট ও অর্ডার বাটন বন্ধ হবে এবং সার্ভারও নতুন অর্ডার নেবে না"
          checked={settings.ordersEnabled}
          onChange={(v) => updateField("ordersEnabled", v)}
          disabled={savingField === "ordersEnabled"}
        />
        <ToggleRow
          label="সব অর্ডারের Telegram নোটিফিকেশন"
          description="অন থাকলে COD সহ প্রতিটি নতুন অর্ডারের তথ্য Telegram-এ আসবে। অফ করলে শুধু বিকাশ/নগদ পেমেন্টের অ্যালার্ট আসবে"
          checked={settings.notifyAllOrdersTelegram}
          onChange={(v) => updateField("notifyAllOrdersTelegram", v)}
          disabled={savingField === "notifyAllOrdersTelegram"}
        />
        <ToggleRow
          label="বিনিয়োগ প্রোগ্রাম"
          description="হোমপেজ ও কাস্টমার ড্যাশবোর্ডে বিনিয়োগের অংশ দেখাবে কিনা"
          checked={settings.enableInvestmentProgram}
          onChange={(v) => updateField("enableInvestmentProgram", v)}
          disabled={savingField === "enableInvestmentProgram"}
        />
        <ToggleRow
          label="কুপন সিস্টেম"
          description="অর্ডারে ডিসকাউন্ট কুপন কোড ব্যবহার করা যাবে"
          checked={settings.enableCoupons}
          onChange={(v) => updateField("enableCoupons", v)}
          disabled={savingField === "enableCoupons"}
        />
      </div>

      {/* গ্রুপ ২ — কোড রাখা আছে, আপাতত ম্যানুয়াল */}
      <div className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="text-lg font-bold text-green-700 mb-1">পরে চালু হবে</h2>
        <p className="text-xs text-gray-400 mb-3">
          কাগজপত্র তৈরি হওয়ার আগ পর্যন্ত বন্ধ রাখুন। পেমেন্ট (Send Money + TrxID) ও কুরিয়ার এখন ম্যানুয়াল
        </p>
        <ToggleRow
          label="Payment Gateway"
          description="SSLCommerz দিয়ে সরাসরি অনলাইন পেমেন্ট (সাইটের পেজে এখনো যুক্ত করা হয়নি)"
          checked={settings.enablePaymentGateway}
          onChange={(v) => updateField("enablePaymentGateway", v)}
          disabled={savingField === "enablePaymentGateway"}
          comingSoon
        />
        <ToggleRow
          label="Courier API (Pathao)"
          description="অ্যাডমিনের অর্ডার পেজ থেকে বাটন চেপে Pathao-তে কুরিয়ার বুক করা"
          checked={!settings.disableLiveCourierAPI}
          onChange={(v) => updateField("disableLiveCourierAPI", !v)}
          disabled={savingField === "disableLiveCourierAPI"}
          comingSoon
        />
      </div>

      {/* গ্রুপ ৩ — সোশ্যাল লিংক */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold text-green-700 mb-4">সোশ্যাল লিংক</h2>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              YouTube চ্যানেল (Subscribe বাটন)
            </label>
            <input
              type="text"
              value={settings.youtubeChannelUrl || ""}
              onChange={(e) =>
                setSettings({ ...settings, youtubeChannelUrl: e.target.value })
              }
              onBlur={(e) => updateField("youtubeChannelUrl", e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Facebook পেজ (Follow বাটন)
            </label>
            <input
              type="text"
              value={settings.facebookPageUrl || ""}
              onChange={(e) =>
                setSettings({ ...settings, facebookPageUrl: e.target.value })
              }
              onBlur={(e) => updateField("facebookPageUrl", e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          ফিল্ড থেকে বাইরে ক্লিক করলেই স্বয়ংক্রিয়ভাবে সেভ হয়ে যাবে
        </p>
      </div>

      {/* গ্রুপ ৪ — /invest পেজের "খামারের বর্তমান অবস্থা" */}
      <div className="bg-white rounded-xl shadow p-6 mt-6">
        <h2 className="text-lg font-bold text-green-700 mb-1">
          খামারের বর্তমান অবস্থা
        </h2>
        <p className="text-xs text-gray-400 mb-4">
          এই সংখ্যাগুলো /invest পেজে সরাসরি দেখানো হবে — নিয়মিত আপডেট করুন
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              গরু
            </label>
            <input
              type="number"
              value={settings.farmCowCount ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  farmCowCount:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
              onBlur={(e) =>
                updateField(
                  "farmCowCount",
                  e.target.value === "" ? 0 : Number(e.target.value),
                )
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              চীনা হাঁস
            </label>
            <input
              type="number"
              value={settings.farmDuckCount ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  farmDuckCount:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
              onBlur={(e) =>
                updateField(
                  "farmDuckCount",
                  e.target.value === "" ? 0 : Number(e.target.value),
                )
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              ছাগল
            </label>
            <input
              type="number"
              value={settings.farmGoatCount ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  farmGoatCount:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
              onBlur={(e) =>
                updateField(
                  "farmGoatCount",
                  e.target.value === "" ? 0 : Number(e.target.value),
                )
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              জমি (বিঘা)
            </label>
            <input
              type="number"
              step="0.1"
              value={settings.farmLandBigha ?? ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  farmLandBigha:
                    e.target.value === "" ? null : Number(e.target.value),
                })
              }
              onBlur={(e) =>
                updateField(
                  "farmLandBigha",
                  e.target.value === "" ? 0 : Number(e.target.value),
                )
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              অবস্থান
            </label>
            <input
              type="text"
              value={settings.farmLocation ?? ""}
              onChange={(e) =>
                setSettings({ ...settings, farmLocation: e.target.value })
              }
              onBlur={(e) => updateField("farmLocation", e.target.value)}
              placeholder={`${siteConfig.address.village}, ${siteConfig.address.region}`}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div className="col-span-2 md:col-span-1">
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Location (English)
            </label>
            <input
              type="text"
              value={settings.farmLocationEn ?? ""}
              onChange={(e) =>
                setSettings({ ...settings, farmLocationEn: e.target.value })
              }
              onBlur={(e) => updateField("farmLocationEn", e.target.value)}
              placeholder={`${siteConfig.address.villageEn}, ${siteConfig.address.regionEn}`}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
