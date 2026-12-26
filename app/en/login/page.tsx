"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { normalizePhone, isValidBDPhone } from "@/lib/phone";
import { siteConfig } from "@/lib/siteConfig";

interface User {
  name?: string;
  phone: string;
}

const STATUS_EN: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  DELIVERY_ONGOING: "Out for Delivery",
  DELIVERED: "Delivered",
  PAID_RETURN: "Paid Return",
  PARTIAL_DELIVERY: "Partial Delivery",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  LOST: "Lost",
  DAMAGED: "Damaged",
};

const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-yellow-50 text-yellow-700 border-yellow-200",
  CONFIRMED: "bg-blue-50 text-blue-700 border-blue-200",
  DELIVERY_ONGOING: "bg-indigo-50 text-indigo-700 border-indigo-200",
  DELIVERED: "bg-green-50 text-green-700 border-green-200",
  PAID_RETURN: "bg-orange-50 text-orange-700 border-orange-200",
  PARTIAL_DELIVERY: "bg-orange-50 text-orange-700 border-orange-200",
  RETURNED: "bg-red-50 text-red-700 border-red-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
  REFUNDED: "bg-gray-50 text-gray-700 border-gray-200",
  LOST: "bg-red-50 text-red-700 border-red-200",
  DAMAGED: "bg-red-50 text-red-700 border-red-200",
};

interface TrackResult {
  orderId: string;
  orderStatus: string;
  courierProvider: string | null;
  courierStatus: string | null;
  createdAt: string;
}

export default function LoginPageEn() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [showForgot, setShowForgot] = useState(false);
  const [forgotPhone, setForgotPhone] = useState("");
  const [forgotMsg, setForgotMsg] = useState("");
  const [forgotError, setForgotError] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  // 🔍 Order track
  const [trackOrderId, setTrackOrderId] = useState("");
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState("");
  const [trackResult, setTrackResult] = useState<TrackResult | null>(null);

  useEffect(() => {
    setError("");
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("user");
      }
    }
    fetch("/api/admin/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.admin) router.push("/admin");
      })
      .catch(() => {});
  }, []);

  function handleLogout() {
    localStorage.removeItem("user");
    setUser(null);
    window.dispatchEvent(new Event("storage"));
    router.refresh();
  }

  async function handleTrackSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = trackOrderId.trim();
    if (!trimmed) {
      setTrackError("Please enter Order ID");
      return;
    }
    setTrackLoading(true);
    setTrackError("");
    setTrackResult(null);
    try {
      const res = await fetch(
        `/api/orders/track?orderId=${encodeURIComponent(trimmed)}`,
      );
      const data = await res.json();
      if (!res.ok) {
        setTrackError(data.error || "Something went wrong");
        return;
      }
      setTrackResult(data);
    } catch {
      setTrackError("Could not connect to server");
    } finally {
      setTrackLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (forgotLoading) return;
    setForgotError("");
    setForgotMsg("");
    if (!forgotPhone) {
      setForgotError("Enter your mobile number");
      return;
    }
    setForgotLoading(true);
    try {
      const res = await fetch("/api/forgot-password-request", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": "en" },
        body: JSON.stringify({ phone: forgotPhone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setForgotError(data.error || "Something went wrong");
        return;
      }
      setForgotMsg(data.message);
    } catch {
      setForgotError("Something went wrong, please try again");
    } finally {
      setForgotLoading(false);
    }
  }

  // 🖥️ পিসি: ব্রাউজারের সেভ করা পাসওয়ার্ডের সাজেশনে ক্লিক করলে নিজে লগইন হবে
  // (মোবাইলে নয় — সেখানে লগইন বাটনে ট্যাপই নিয়ম)
  const autofillRef = useRef(false);
  const interactedRef = useRef(false);
  useEffect(() => {
    // ইউজার পেজে কিছু একটা করার আগে (পেজ লোডেই অটোফিল হলে) অটো-লগইন হবে না
    const mark = () => {
      interactedRef.current = true;
    };
    window.addEventListener("pointerdown", mark, { once: true });
    window.addEventListener("keydown", mark, { once: true });
    return () => {
      window.removeEventListener("pointerdown", mark);
      window.removeEventListener("keydown", mark);
    };
  }, []);
  useEffect(() => {
    if (!autofillRef.current) return;
    const isDesktop = window.matchMedia(
      "(min-width: 768px) and (hover: hover) and (pointer: fine)",
    ).matches;
    if (
      !isDesktop ||
      !interactedRef.current ||
      loading ||
      !isValidBDPhone(phone) ||
      !password
    )
      return;
    autofillRef.current = false; // একবারই চেষ্টা, ভুল হলে লুপ হবে না
    handleLogin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phone, password]);

  async function handleLogin() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": "en" },
        body: JSON.stringify({ phone, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login failed");
        setLoading(false);
        return;
      }
      localStorage.setItem("user", JSON.stringify(data.user));
      setUser(data.user);
      window.dispatchEvent(new Event("storage"));
      setLoading(false);
      const next = new URLSearchParams(window.location.search).get("next") || "";
      router.push(/^\/(en\/)?(order|cart)(\?|$)/.test(next) ? next : "/en/customer/dashboard");
    } catch (err) {
      console.error(err);
      setError("Something went wrong, please try again");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center pt-12 pb-16 px-1">
      <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md">
        {/* 🔍 Search by Order ID */}
        {/* ⛔ অর্ডার সার্চ এখন /track পেজে আছে, তাই এখানে লুকানো (ফেরাতে hidden-এর জায়গায় mb-6 pb-6 border-b border-gray-100 দিন) */}
        <div className="hidden">
          <p className="font-bold text-green-800 text-center text-sm mb-3">
            {" "}
            Search by Order ID
          </p>
          <form onSubmit={handleTrackSearch} className="flex gap-2">
            <input
              type="text"
              value={trackOrderId}
              onChange={(e) => setTrackOrderId(e.target.value.toUpperCase())}
              placeholder=""
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-green-500 tracking-wider font-mono"
            />
            <button
              type="submit"
              disabled={trackLoading}
              className="bg-green-700 text-white px-4 py-2.5 rounded-lg font-bold text-sm hover:bg-green-600 transition disabled:opacity-50 shrink-0"
            >
              {trackLoading ? "..." : "Search"}
            </button>
          </form>
          {trackError && (
            <p className="text-red-500 text-xs text-center mt-2 font-medium">
              {trackError}
            </p>
          )}
          {trackResult && (
            <div className="mt-3 bg-green-50 border border-green-100 rounded-xl p-3 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Order ID</span>
                <span className="font-bold text-gray-900 tracking-wider text-sm">
                  {trackResult.orderId}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Date</span>
                <span className="text-sm text-gray-700">
                  {new Date(trackResult.createdAt).toLocaleDateString("en-US")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Status</span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                    STATUS_COLOR[trackResult.orderStatus] ||
                    "bg-gray-50 text-gray-700 border-gray-200"
                  }`}
                >
                  {STATUS_EN[trackResult.orderStatus] ||
                    trackResult.orderStatus}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">Courier</span>
                <span className="text-sm font-medium text-gray-700">
                  {trackResult.courierProvider || trackResult.courierStatus
                    ? `${trackResult.courierProvider || ""}${
                        trackResult.courierProvider && trackResult.courierStatus
                          ? " • "
                          : ""
                      }${trackResult.courierStatus || ""}`
                    : "—"}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-green-800">
            {siteConfig.brand.nameEn}
          </h1>
          <p className="text-sm text-yellow-600 mt-1">
            From Our Farm To Your Door
          </p>
        </div>
        {user ? (
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-8 h-8 text-green-700"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-800 mb-1">My Account</h2>
            <p className="text-gray-600 text-sm mb-6">Mobile: {user.phone}</p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => router.push("/en/customer/dashboard")}
                className="w-full bg-green-700 text-white py-3 rounded-lg font-bold text-base touch-manipulation active:scale-[0.98] transition-all"
              >
                Go to Dashboard
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full bg-red-50 text-red-600 py-3 rounded-lg font-bold text-base border border-red-200 touch-manipulation active:scale-[0.98] transition-all"
              >
                Log Out
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="text-xl font-bold text-gray-800 mb-6">Login</h2>
            <form
              onSubmit={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                // ⌨️ Enter চাপলে লগইন (বাটন চালু থাকার একই শর্তে)
                if (
                  e.key === "Enter" &&
                  !loading &&
                  isValidBDPhone(phone) &&
                  password
                ) {
                  e.preventDefault();
                  handleLogin();
                }
              }}
            >
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="username"
                  required
                  placeholder="01XXXXXXXXX"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 13))
                  }
                  onBlur={(e) => setPhone(normalizePhone(e.target.value))}
                  className="w-full border border-gray-300 rounded-lg px-4 py-3 text-gray-800 text-[16px] focus:outline-none focus:border-green-500 touch-manipulation"
                />
                {phone.length > 0 && (
                  <p
                    className={`text-xs mt-1.5 ${isValidBDPhone(phone) ? "text-green-600" : "text-orange-600"}`}
                  >
                    {isValidBDPhone(phone)
                      ? "✓ Valid format"
                      : `Enter ${11 - phone.length > 0 ? 11 - phone.length : 0} more digit(s) (11 digits total)`}
                  </p>
                )}
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      // টাইপ/পেস্টে inputType থাকে; ব্রাউজার অটোফিলে থাকে না (বা insertReplacementText)
                      const t = (e.nativeEvent as InputEvent).inputType;
                      autofillRef.current = !t || t === "insertReplacementText";
                      setPassword(e.target.value);
                    }}
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 pr-12 text-gray-800 text-[16px] focus:outline-none focus:border-green-500 touch-manipulation"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-600 p-1"
                    tabIndex={-1}
                  >
                    {showPassword ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
                        />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
              {error && (
                <p className="text-red-500 text-sm mb-4 bg-red-50 p-3 rounded-lg text-center font-medium">
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={handleLogin}
                disabled={loading || !isValidBDPhone(phone) || !password}
                className="w-full bg-green-700 text-white py-3.5 rounded-lg font-bold text-lg
                           transition-all duration-150
                           active:bg-green-800 active:scale-[0.98] touch-manipulation
                           disabled:opacity-60 disabled:pointer-events-none
                           flex items-center justify-center gap-3"
              >
                {loading ? (
                  <>
                    <svg
                      className="animate-spin h-5 w-5 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Logging in...</span>
                  </>
                ) : (
                  "Login"
                )}
              </button>
            </form>
            <p className="text-center text-sm mt-4">
              <button
                type="button"
                onClick={() => {
                  setShowForgot(!showForgot);
                  setForgotMsg("");
                  setForgotError("");
                  setForgotPhone("");
                }}
                className="text-yellow-700 font-medium hover:underline"
              >
                Forgot password?
              </button>
            </p>
            {showForgot && (
              <div className="bg-yellow-50 rounded-xl p-4 border border-yellow-200 mt-3 text-left">
                {forgotMsg ? (
                  <p className="text-green-700 text-sm font-medium text-center">
                    {forgotMsg}
                  </p>
                ) : (
                  <>
                    <p className="text-gray-600 text-xs mb-2">
                      Enter your mobile number and we'll help you out
                    </p>
                    <input
                      type="tel"
                      placeholder="01XXXXXXXXX"
                      value={forgotPhone}
                      onChange={(e) =>
                        setForgotPhone(
                          e.target.value.replace(/\D/g, "").slice(0, 13),
                        )
                      }
                      onBlur={(e) =>
                        setForgotPhone(normalizePhone(e.target.value))
                      }
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-2 focus:outline-none focus:border-yellow-400"
                    />
                    {forgotPhone.length > 0 && !isValidBDPhone(forgotPhone) && (
                      <p className="text-orange-600 text-xs mb-2">
                        Enter{" "}
                        {11 - forgotPhone.length > 0
                          ? 11 - forgotPhone.length
                          : 0}{" "}
                        more digit(s) (11 digits total)
                      </p>
                    )}
                    {forgotError && (
                      <p className="text-red-500 text-xs mb-2">{forgotError}</p>
                    )}
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      disabled={forgotLoading || !isValidBDPhone(forgotPhone)}
                      className="w-full bg-yellow-500 text-white py-2 rounded-lg font-bold text-sm hover:bg-yellow-400 transition disabled:opacity-50"
                    >
                      {forgotLoading ? "Sending..." : "Send Request"}
                    </button>
                  </>
                )}
                <p className="text-center text-xs text-gray-500 mt-3 pt-3 border-t border-yellow-200">
                  <Link
                    href="/en/reset-password"
                    className="hover:underline font-medium"
                  >
                    Got a code? Set your password
                  </Link>
                </p>
              </div>
            )}
            <p className="text-center text-sm text-gray-500 mt-6">
              New customer?{" "}
              <Link
                href="/en/register"
                className="text-green-700 font-bold hover:underline"
              >
                Create an Account
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
