"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

// লগইন না থাকলে অর্ডার/কার্ট পেজের উপরে ছোট নোটিশ
export default function LoginNotice({ en = false }: { en?: boolean }) {
  const [href, setHref] = useState("");

  useEffect(() => {
    fetch("/api/customer/profile")
      .then((res) => {
        if (res.ok) return; // লগইন করা আছে
        const next = window.location.pathname + window.location.search;
        setHref(`${en ? "/en" : ""}/login?next=${encodeURIComponent(next)}`);
      })
      .catch(() => {});
  }, [en]);

  if (!href) return null;

  return (
    <div className="flex items-center justify-between gap-2 bg-green-50 border border-green-200 rounded-xl px-3 py-2 mb-3 text-sm">
      <span className="text-gray-800">
        {en ? "Already have an account?" : "আগে থেকে অ্যাকাউন্ট আছে?"}
      </span>
      <Link href={href} className="font-bold text-green-700 underline">
        {en ? "Log in" : "লগইন করুন"}
      </Link>
    </div>
  );
}