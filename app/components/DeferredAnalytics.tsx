"use client";

import { useEffect, useState } from "react";
import { GoogleAnalytics } from "@next/third-parties/google";
import ClarityScript from "./ClarityScript";

// GA + Clarity প্রথম লোডে নয়: ভিজিটর প্রথমবার স্ক্রল/টাচ/ক্লিক করলে,
// অথবা ১০ সেকেন্ড পরে লোড হবে। এতে পেজ স্পিড (LCP/TBT) ভালো থাকে।
const EVENTS = ["scroll", "touchstart", "pointerdown", "keydown", "mousemove"];

export default function DeferredAnalytics({ gaId }: { gaId: string }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let done = false;
    let later: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(go, 10000);

    function cleanup() {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, go));
    }
    function go() {
      if (done) return;
      done = true;
      cleanup();
      // ইন্টার‍্যাকশন শেষ হওয়ার পর, ব্রাউজার ফাঁকা হলে লোড (INP ভালো থাকে)
      later = setTimeout(() => {
        if ("requestIdleCallback" in window) {
          window.requestIdleCallback(() => setReady(true), { timeout: 2000 });
        } else {
          setReady(true);
        }
      }, 1500);
    }

    EVENTS.forEach((e) =>
      window.addEventListener(e, go, { passive: true }),
    );
    return () => {
      cleanup();
      if (later) clearTimeout(later);
    };
  }, []);

  if (!ready) return null;

  return (
    <>
      <GoogleAnalytics gaId={gaId} />
      {/* Microsoft Clarity (admin/agent বাদ — ভেতরেই হ্যান্ডেল করা আছে) */}
      <ClarityScript />
    </>
  );
}
