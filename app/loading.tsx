"use client";

import { usePathname } from "next/navigation";

// হোম পেজ লোড হওয়ার সময় "কঙ্কাল" ফ্রেম — আসল হোম পেজের একই ক্রম ও মাপে
// (ক্যাটাগরি বার → হিরো → ক্যাপসুল → জনপ্রিয় পণ্য → ক্যাটাগরি সেকশন → পণ্য গ্রিড)
// হোম পেজের লেআউট বদলালে এখানকার মাপও মিলিয়ে বদলাতে হবে, নইলে লোড শেষে লাফ দেবে।

function ProductCardSkeleton({ extra = false }: { extra?: boolean }) {
  return (
    <div
      className={`bg-white rounded-xl overflow-hidden ${
        extra ? "hidden lg:block" : ""
      }`}
    >
      <div className="aspect-square bg-gray-200" />
      <div className="p-2 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-1/2" />
        <div className="h-4 bg-gray-200 rounded w-2/5" />
      </div>
      <div className="mt-1 pt-2 border-t border-gray-100 px-3 pb-3">
        <div className="h-9 bg-gray-200 rounded-xl w-full" />
      </div>
    </div>
  );
}

function TopSellerSkeleton() {
  return (
    <div className="flex bg-white rounded-2xl overflow-hidden">
      <div className="w-2/3 shrink-0 aspect-[16/9] bg-gray-200" />
      <div className="flex-1 p-3 space-y-2">
        <div className="h-3 w-1/2 bg-gray-200 rounded-full" />
        <div className="h-3 w-4/5 bg-gray-200 rounded" />
        <div className="h-4 w-1/3 bg-gray-200 rounded" />
        <div className="h-7 w-full bg-gray-200 rounded-xl mt-2" />
      </div>
    </div>
  );
}

// সাধারণ স্কেলিটন — যেসব পেজের নিজস্ব স্কেলিটন নেই (ব্লগ, কার্ট, ইনভেস্ট, FAQ ইত্যাদি)
// কোনো নির্দিষ্ট পেজের চেহারা নকল করে না, শুধু বোঝায় পেজ আসছে
function GenericSkeleton() {
  return (
    <div
      className="bg-green-50 min-h-[70vh] px-4 py-6 font-[family-name:var(--font-hind-siliguri)] animate-pulse"
      role="status"
      aria-busy="true"
    >
      <span className="sr-only">Loading…</span>
      <div className="max-w-5xl mx-auto">
        <div className="h-7 w-48 rounded-full bg-gray-200 mb-3" />
        <div className="h-4 w-2/3 max-w-md rounded bg-gray-200 mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl p-4 space-y-3">
              <div className="h-28 rounded-xl bg-gray-200" />
              <div className="h-4 w-3/4 rounded bg-gray-200" />
              <div className="h-4 w-1/2 rounded bg-gray-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Loading() {
  const pathname = usePathname() ?? "";
  const path = pathname.replace(/\/+$/, "") || "/";
  const isHome = path === "/" || path === "/en";
  return isHome ? <HomeSkeleton /> : <GenericSkeleton />;
}

function HomeSkeleton() {
  return (
    <div
      className="font-[family-name:var(--font-hind-siliguri)] animate-pulse"
      role="status"
      aria-busy="true"
    >
      <span className="sr-only">Loading…</span>

      {/* ক্যাটাগরি বার — শুধু মোবাইলে, নেভবারের নিচে */}
      <div className="md:hidden sticky top-[72px] z-40 -mt-1 bg-green-800 -mb-px px-2 pt-1.5 pb-1.5">
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-7 rounded-full bg-green-700" />
          ))}
        </div>
      </div>

      {/* হিরো স্লাইডার */}
      <div className="bg-green-50 px-3 pt-3 pb-4 md:px-6 md:pt-5 md:pb-6">
        <div className="hidden md:grid md:grid-cols-2 gap-4 h-[300px] max-w-7xl mx-auto">
          <div className="rounded-3xl bg-gray-200" />
          <div className="rounded-3xl bg-gray-200" />
        </div>
        <div className="md:hidden aspect-video rounded-2xl bg-gray-200" />
      </div>

      {/* ট্রাস্ট ক্যাপসুল */}
      <div className="bg-green-50 pt-1 pb-2 px-4">
        <div className="flex justify-center gap-1 md:gap-3">
          <div className="h-6 w-24 rounded-full bg-gray-200" />
          <div className="h-6 w-24 rounded-full bg-gray-200" />
          <div className="h-6 w-28 rounded-full bg-gray-200" />
        </div>
      </div>

      {/* জনপ্রিয় পণ্য */}
      <div className="bg-green-50 py-6 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center mb-5">
            <div className="h-9 w-56 rounded-full bg-gray-200" />
          </div>
          <div className="hidden md:grid md:grid-cols-2 gap-6">
            <TopSellerSkeleton />
            <TopSellerSkeleton />
          </div>
          <div className="md:hidden">
            <TopSellerSkeleton />
          </div>
        </div>
      </div>

      {/* ক্যাটাগরি সেকশন (ঘী/মধু/তেল/গুড়) */}
      <div className="bg-green-50 py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center mb-4">
            <div className="h-10 w-44 rounded-full bg-gray-200" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <ProductCardSkeleton key={i} extra={i >= 4} />
            ))}
          </div>
          <div className="flex justify-center mt-3">
            <div className="h-4 w-28 rounded bg-gray-200" />
          </div>
        </div>
      </div>

      {/* সব পণ্যের গ্রিড */}
      <div className="bg-green-50 py-3 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-center mb-5">
            <div className="h-9 w-48 rounded-full bg-gray-200" />
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-2">
            {Array.from({ length: 10 }).map((_, i) => (
              <ProductCardSkeleton key={i} extra={i >= 6} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}