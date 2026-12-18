"use client";
import { useBackToClose } from "@/app/components/useBackToClose";
import { useState, useEffect } from "react";

export default function NoticeModal() {
  const [isVisible, setIsVisible] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const lastShown = localStorage.getItem("farmer_kamol_notice_last_shown");
    const twelveHours = 12 * 60 * 60 * 1000;
    if (!lastShown || Date.now() - parseInt(lastShown) > twelveHours) {
      // LCP খারাপ না হওয়ার জন্য ২.৫ সেকেন্ড পরে দেখানো হচ্ছে (BN-এর মতো)
      const timer = setTimeout(() => {
        setIsVisible(true);
        localStorage.setItem(
          "farmer_kamol_notice_last_shown",
          Date.now().toString(),
        );
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (isPaused || !isVisible) return;
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 15000);
    return () => clearTimeout(timer);
  }, [isPaused, isVisible]);

  useBackToClose(isVisible, () => setIsVisible(false));
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/60 p-4">
      <div
        className="bg-white p-8 rounded-2xl shadow-2xl relative max-w-lg w-full text-center border-4 border-green-700"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
      >
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-4 right-6 text-gray-500 hover:text-black font-bold text-2xl"
        >
          ✕
        </button>

        <h3 className="text-2xl font-bold text-green-800 mb-4">Welcome</h3>
        <p className="text-lg text-gray-700 leading-relaxed">
          Welcome to "Farmer Kamol" — you'll find all our products right here!
          Order now, and watch our videos here too. "Thank you"
        </p>
      </div>
    </div>
  );
}
