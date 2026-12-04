// অর্ডার ফর্মের লোডিং ফ্রেম — আসল ফর্মের একই মাপে (পণ্য কার্ড → ইনপুট ঘর → পেমেন্ট → মোট → বাটন)
// বাংলা ও ইংরেজি দুই অর্ডার পেজেই ব্যবহার হয়। ফর্মের লেআউট বদলালে এখানকার মাপ মেলাতে হবে।

function Field({ tall = false }: { tall?: boolean }) {
    return (
      <div>
        <div className="h-3 w-16 rounded bg-gray-200 mb-2" />
        <div className={`${tall ? "h-[58px]" : "h-[38px]"} rounded-lg bg-gray-200`} />
      </div>
    );
  }
  
  export default function OrderFormSkeleton({ message }: { message?: string }) {
    return (
      <div
        className="max-w-lg mx-auto px-3 py-4 animate-pulse"
        role="status"
        aria-busy="true"
      >
        {/* পণ্য কার্ড */}
        <div className="bg-white rounded-xl p-3 mb-3 border border-green-200 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/5 rounded bg-gray-200" />
              <div className="h-5 w-1/3 rounded bg-gray-200" />
            </div>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
            <div className="h-3 w-12 rounded bg-gray-200" />
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-full bg-gray-200" />
              <div className="w-12 h-[38px] rounded-lg bg-gray-200" />
              <div className="w-6 h-6 rounded-full bg-gray-200" />
            </div>
          </div>
        </div>
  
        {/* ফর্ম */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Field />
            <Field />
          </div>
  
          {/* Address ফিল্ডের জায়গায় লোডিং মেসেজ */}
          <div>
            <div className="h-3 w-16 rounded bg-gray-200 mb-2" />
            {message ? (
              <div className="h-[58px] rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center px-3">
                <p className="text-sm font-medium text-gray-800 text-center">
                  {message}
                </p>
              </div>
            ) : (
              <div className="h-[58px] rounded-lg bg-gray-200" />
            )}
          </div>
  
          <div className="grid grid-cols-2 gap-2">
            <Field />
            <Field />
          </div>
  
          {/* পেমেন্ট পদ্ধতি */}
          <div>
            <div className="h-3 w-24 rounded bg-gray-200 mb-2" />
            <div className="grid grid-cols-2 gap-2">
              <div className="h-10 rounded-lg bg-gray-200" />
              <div className="h-10 rounded-lg bg-gray-200" />
            </div>
          </div>
  
          {/* মোট */}
          <div className="bg-gray-50 rounded-lg p-3 space-y-2">
            <div className="flex justify-between">
              <div className="h-4 w-24 rounded bg-gray-200" />
              <div className="h-4 w-20 rounded bg-gray-200" />
            </div>
            <div className="flex justify-between border-t pt-2">
              <div className="h-4 w-10 rounded bg-gray-200" />
              <div className="h-4 w-16 rounded bg-gray-200" />
            </div>
          </div>
  
          {/* কনফার্ম বাটন */}
          <div className="h-12 rounded-xl bg-gray-200" />
        </div>
      </div>
    );
  }