// শপ পেজের লোডিং ফ্রেম — আসল শপ পেজের একই ক্রমে (ব্রেডক্রাম্ব → চিপ বার → শিরোনাম → ক্যাপসুল → ক্যাটাগরি → ব্যানার → কার্ড)
// ব্যবহার: বাংলা (/shop) ও ইংরেজি (/en/shop) দুই জায়গায়। শপের লেআউট বদলালে এখানকার মাপও মিলিয়ে নিতে হবে।

function ProductCardSkeleton() {
    return (
      <div className="bg-white rounded-xl overflow-hidden border border-gray-100">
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
  
  export default function ShopLoading() {
    return (
      <div
        className="animate-pulse font-[family-name:var(--font-hind-siliguri)]"
        role="status"
        aria-busy="true"
      >
        <span className="sr-only">Loading…</span>
  
        <div className="bg-green-50 h-4 md:h-2" />
  
        {/* মোবাইলে ব্রেডক্রাম্ব */}
        <div className="bg-green-50 px-2 pb-1 md:hidden">
          <div className="max-w-7xl mx-auto">
            <div className="h-5 w-24 rounded bg-gray-200" />
          </div>
        </div>
  
        {/* ক্যাটাগরি চিপ বার (PC-তে ব্রেডক্রাম্বসহ এক লাইনে) */}
        <div className="bg-green-50 shadow-sm px-2 py-1.5 md:py-1">
          <div className="max-w-7xl mx-auto flex items-center md:gap-4">
            <div className="hidden md:block h-7 w-32 rounded bg-gray-200" />
            <div className="flex gap-1.5 overflow-hidden min-w-0 md:ml-auto">
              {["w-16", "w-20", "w-24", "w-16", "w-20"].map((w, i) => (
                <div
                  key={i}
                  className={`shrink-0 h-6 rounded-full bg-gray-200 ${w}`}
                />
              ))}
            </div>
          </div>
        </div>
  
        <div className="max-w-7xl mx-auto px-2 py-1">
          {/* শিরোনাম + ক্যাপসুল */}
          <div className="flex flex-col items-center mb-3">
            <div className="h-8 md:h-9 w-56 rounded-full bg-gray-200" />
            <div className="h-4 w-44 rounded bg-gray-200 mt-2.5" />
            <div className="flex justify-center gap-1 md:gap-3 mt-3">
              <div className="h-6 w-24 rounded-full bg-gray-200" />
              <div className="h-6 w-24 rounded-full bg-gray-200" />
              <div className="h-6 w-28 rounded-full bg-gray-200" />
            </div>
          </div>
  
          {/* প্রথম ক্যাটাগরি: টাইটেল + ব্যানার + কার্ড */}
          <section className="mb-6">
            <div className="flex justify-center mb-3">
              <div className="h-[47px] w-44 rounded-full bg-gray-200" />
            </div>
            <div className="rounded-xl h-28 md:h-56 mb-3 bg-gray-200" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          </section>
        </div>
      </div>
    );
  }