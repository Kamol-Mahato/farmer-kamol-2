'use client';

import Link from "next/link";
import Image from "next/image";
import { siteConfig } from "@/lib/siteConfig";

export default function EnError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 text-center">
      <Image
        src={siteConfig.domain.logo}
        alt={siteConfig.brand.nameEn}
        width={80}
        height={80}
        className="w-20 h-20 rounded-full mb-4 object-cover"
      />
      <h1 className="text-2xl font-bold text-green-800 mb-2">
        Something went wrong
      </h1>
      <p className="text-gray-500 mb-6 text-sm max-w-sm">
        We are temporarily unable to load this page. Please try again, or go back
        to the homepage.
      </p>
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={() => reset()}
          className="bg-green-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-green-600 transition"
        >
          Try Again
        </button>
        <Link
          href="/en"
          className="border-2 border-green-700 text-green-700 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-green-50 transition"
        >
          Go to Homepage
        </Link>
        <Link
          href="/en/shop"
          className="border-2 border-green-600 text-green-600 px-6 py-2.5 rounded-xl font-bold text-sm hover:bg-yellow-50 transition"
        >
          Visit Shop
        </Link>
      </div>
    </div>
  );
}