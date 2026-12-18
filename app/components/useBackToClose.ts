"use client";
import { useEffect, useRef } from "react";

// পপআপ/ছবি খোলা থাকলে ব্রাউজার বা ফোনের Back চাপলে পপআপ বন্ধ হবে, পেজ ছাড়বে না।
// ক্রস/বাইরে চাপলে history-র বাড়তি ধাপটা নিজে সরে যাবে।
export function useBackToClose(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const key = `popup-${Date.now()}-${Math.random()}`;
    window.history.pushState({ ...(window.history.state || {}), popup: key }, "");
    let viaBack = false;
    const onPop = () => {
      viaBack = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      if (viaBack) return;
      setTimeout(() => {
        if (window.history.state?.popup === key) window.history.back();
      }, 0);
    };
  }, [open]);
}
