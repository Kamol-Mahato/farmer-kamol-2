"use client";
import CouponBox, { type AppliedCoupon } from "@/app/components/CouponBox";
import LoginNotice from "@/app/components/LoginNotice";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { districts, upazilas, upazilasEn } from "@/lib/bd-locations";
import { normalizePhone, isValidBDPhone } from "@/lib/phone";
import { siteConfig } from "@/lib/siteConfig";
import { translateUnit } from "@/lib/unitTranslate";

type CartItem = {
  id: number;
  name: string;
  price: number;
  unit: string;
  image: string;
  quantity: number;
  sizeId?: number | null;
};

// একই পণ্যের আলাদা সাইজ আলাদা লাইন
const keyOf = (i: CartItem) => `${i.id}-${i.sizeId ?? 0}`;

/** English upazila list — ঢাকায় BN/EN mismatch হলে Bangla থেকে (English) অংশ বের করে */
function getEnglishUpazilas(districtId: number): string[] {
  const bn = upazilas[districtId] || [];
  const en = upazilasEn[districtId] || [];
  if (bn.length === en.length && en.length > 0) return en;
  return bn.map((u) => {
    const m = u.match(/\(([^)]+)\)\s*$/);
    return m ? m[1].trim() : u;
  });
}

function DistrictSearch({
  districts,
  value,
  onSelect,
}: {
  districts: { id: number; name: string; en_name: string }[];
  value: string;
  onSelect: (d: { id: number; name: string; en_name: string }) => void;
}) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const filtered = districts.filter((d) =>
    d.en_name.toLowerCase().includes(query.toLowerCase()),
  );

  // কীবোর্ড সাজেশনে ট্যাপ করলে নাম হুবহু মিললে নিজে থেকেই সিলেক্ট হবে
  function autoPick(v: string) {
    const t = v.trim().toLowerCase();
    if (!t) return;
    const hit = districts.find(
      (d) => d.en_name.toLowerCase() === t || d.name === v.trim(),
    );
    if (hit && hit.en_name !== value) {
      setQuery("");
      onSelect(hit);
    }
  }
  return (
    <div className="relative">
      <input
        type="text"
        value={query || value}
        onChange={(e) => {
          setQuery(e.target.value);
          setShow(true);
        }}
        onFocus={() => {
          setQuery("");
          setShow(true);
        }}
        onBlur={() => setTimeout(() => setShow(false), 200)}
        placeholder="Type or select district"
        onBlurCapture={(e) => autoPick(e.target.value)}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
      />
      {show && filtered.length > 0 && (
        <div className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto mt-1">
          {filtered.map((d) => (
            <div
              key={d.id}
              className="px-3 py-2 text-sm hover:bg-green-50 cursor-pointer"
              onMouseDown={() => {
                setQuery("");
                setShow(false);
                onSelect(d);
              }}
            >
              {d.en_name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UpazilaSearch({
  upazilas,
  value,
  onSelect,
  disabled,
}: {
  upazilas: string[];
  value: string;
  onSelect: (u: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState(false);
  const filtered = upazilas.filter((u) =>
    u.toLowerCase().includes(query.toLowerCase()),
  );

  // কীবোর্ড সাজেশনে ট্যাপ করলে নাম হুবহু মিললে নিজে থেকেই সিলেক্ট হবে
  function autoPick(v: string) {
    const t = v.trim().toLowerCase();
    if (!t) return;
    const hit = upazilas.find(
      (u) =>
        u.toLowerCase() === t || u.split("(")[0].trim().toLowerCase() === t,
    );
    if (hit && hit !== value) {
      setQuery("");
      onSelect(hit);
    }
  }
  return (
    <div className="relative">
      <input
        type="text"
        value={query || value}
        onChange={(e) => {
          setQuery(e.target.value);
          setShow(true);
        }}
        onFocus={() => {
          setQuery("");
          setShow(true);
        }}
        onBlur={() => setTimeout(() => setShow(false), 200)}
        placeholder={
          disabled ? "Select district first" : "Type or select upazila"
        }
        onBlurCapture={(e) => autoPick(e.target.value)}
        disabled={disabled}
        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500 disabled:bg-gray-100"
      />
      {show && filtered.length > 0 && (
        <div className="absolute z-50 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto mt-1">
          {filtered.map((u) => (
            <div
              key={u}
              className="px-3 py-2 text-sm hover:bg-green-50 cursor-pointer"
              onMouseDown={() => {
                setQuery("");
                setShow(false);
                onSelect(u);
              }}
            >
              {u}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  // ✅ কার্টে শুধু বাংলা নাম সেভ থাকে — তাই ইংরেজি নাম DB থেকে এনে এখানে রাখা হয়
  const [namesEn, setNamesEn] = useState<Record<number, string>>({});
  const [selectedDistrictId, setSelectedDistrictId] = useState<number | null>(
    null,
  );
  const [locErr, setLocErr] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const discount = coupon?.discount ?? 0;
  const [form, setForm] = useState({
    name: "",
    phone: "",
    district: "",
    upazila: "",
    address: "",
    customerNote: "",
    paymentMethod: "",
    gatewayName: "",
    trxId: "",
  });
  const [copied, setCopied] = useState(false);
  function copyNumber() {
    navigator.clipboard.writeText(siteConfig.payment.bkashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ✅ key fix: "farmer_kamol_cart"
  function loadCart() {
    const stored = JSON.parse(
      localStorage.getItem("farmer_kamol_cart") || "[]",
    );
    setCart(stored);
    setLoaded(true);
  }

  useEffect(() => {
    loadCart();
    window.addEventListener("cartUpdated", loadCart);
    window.addEventListener("storage", loadCart);
    return () => {
      window.removeEventListener("cartUpdated", loadCart);
      window.removeEventListener("storage", loadCart);
    };
  }, []);

  const cartIdsKey = cart.map((i) => i.id).join(",");
  useEffect(() => {
    if (!cartIdsKey) return;
    let cancelled = false;
    cartIdsKey.split(",").forEach(async (idStr) => {
      const id = Number(idStr);
      try {
        const res = await fetch(`/api/products/${id}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.nameEn) {
          setNamesEn((prev) =>
            prev[id] === data.nameEn ? prev : { ...prev, [id]: data.nameEn },
          );
        }
      } catch {
        // নেটওয়ার্ক সমস্যা হলে বাংলা নামই দেখাবে
      }
    });
    return () => {
      cancelled = true;
    };
  }, [cartIdsKey]);

  useEffect(() => {
    // ✅ Auto-fill name/address for logged-in customers
    async function fetchProfileForAutofill() {
      try {
        const res = await fetch("/api/customer/profile");
        if (!res.ok) return; // guest — nothing to do
        const data = await res.json();
        setIsLoggedIn(true);
        setForm((prev) => ({
          ...prev,
          name: data.name || prev.name,
          phone: data.phone || prev.phone,
          district: data.district || prev.district,
          upazila: data.upazila || prev.upazila,
          address: data.address || prev.address,
        }));
        if (data.districtId) setSelectedDistrictId(data.districtId);
      } catch {
        // silently ignore — form still works for guests
      }
    }
    fetchProfileForAutofill();
  }, []);

  function updateQuantity(key: string, delta: number) {
    const updated = cart.map((item) =>
      keyOf(item) === key
        ? { ...item, quantity: Math.max(1, item.quantity + delta) }
        : item,
    );
    setCart(updated);
    // ✅ key fix
    localStorage.setItem("farmer_kamol_cart", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("cartUpdated"));
  }

  function removeItem(key: string) {
    const updated = cart.filter((item) => keyOf(item) !== key);
    setCart(updated);
    // ✅ key fix
    localStorage.setItem("farmer_kamol_cart", JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent("cartUpdated"));
  }

  function handleChange(
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  const totalQty = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalProductPrice = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );
  const isDhaka = selectedDistrictId === 21;
  const base = isDhaka ? 75 : 120;
  const extra = isDhaka ? 20 : 30;
  const deliveryCharge =
    selectedDistrictId === null
      ? 75
      : totalQty > 1
        ? base + (totalQty - 1) * extra
        : base;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) {
      setError("Cart is empty");
      return;
    }
    if (!form.district || !form.upazila) {
      setError("");
      setLocErr(true);
      document
        .getElementById("loc-box")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (
      !form.name.trim() ||
      !form.phone.trim() ||
      !form.district ||
      !form.upazila ||
      !form.address.trim()
    ) {
      setError("Please fill in all details correctly");
      return;
    }
    if (!isValidBDPhone(form.phone)) {
      setError(
        "Your mobile number is invalid (must be 11 digits and start with 01)",
      );
      return;
    }
    if (!form.paymentMethod) {
      setError(
        "Please select a payment method (Cash on Delivery or Online Payment)",
      );
      return;
    }
    if (form.paymentMethod === "GATEWAY") {
      if (!form.gatewayName) {
        setError(
          "Please select which method (bKash/Nagad/Rocket) you sent money through",
        );
        return;
      }
      if (!form.trxId.trim()) {
        setError("Please enter the Transaction ID (TrxID)");
        return;
      }
    }
    setLoading(true);
    setError("");
    const fullAddress = `${form.address}, ${form.upazila}, ${form.district}`;
    try {
      const res = await fetch("/api/orders/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-locale": "en" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          address: fullAddress,
          items: cart.map((item) => ({
            productId: item.id,
            sizeId: item.sizeId ?? null,
            quantity: item.quantity,
          })),
          customerNote: form.customerNote,
          districtId: selectedDistrictId,
          paymentMethod: form.paymentMethod,
          gatewayName:
            form.paymentMethod === "GATEWAY" ? form.gatewayName : null,
          trxId: form.paymentMethod === "GATEWAY" ? form.trxId.trim() : null,
          couponCode: coupon?.code,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong");
        setLoading(false);
        return;
      }
      // ✅ key fix
      localStorage.removeItem("farmer_kamol_cart");
      window.dispatchEvent(new CustomEvent("cartUpdated"));
      setSuccess(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setError("Something went wrong, please try again");
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 w-full max-w-md text-center">
          <div className="text-6xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-green-800 mb-2">
            Order Placed Successfully!
          </h2>
          <p className="text-gray-500 mb-6 text-sm">
            We&apos;ll contact you shortly.
          </p>
          <button
            onClick={() => router.push("/en/shop")}
            className="bg-green-700 text-white px-6 py-2 rounded-xl font-bold hover:bg-green-600 transition"
          >
            Back to Shop
          </button>
        </div>
      </div>
    );
  }

  if (loaded && cart.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center py-10  px-6 text-center">
        <div className="text-6xl mb-1">🛒</div>
        <h2 className="text-xl font-bold text-gray-700 mb-2">
          Your cart is empty
        </h2>
        <button
          onClick={() => router.push("/en/shop")}
          className="bg-green-700 text-white px-4 py-2 rounded-xl font-bold hover:bg-green-600 transition mt-4"
        >
          Start Shopping
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-3 py-4">
      <LoginNotice en />
      <h1 className="text-xl font-bold text-gray-800 mb-3">Your Cart</h1>
      <div className="space-y-2 mb-4">
        {cart.map((item) => (
          <div
            key={keyOf(item)}
            className="bg-white rounded-xl p-3 border border-gray-100 shadow-sm flex items-center gap-3"
          >
            <img
              src={item.image}
              alt={namesEn[item.id] || item.name}
              className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
            />
            <div className="flex-1">
              <p className="font-bold text-gray-800 text-sm">
                {namesEn[item.id] || item.name}
              </p>
              <p className="text-black font-bold text-sm">
                ৳ {item.price}{" "}
                <span className="text-gray-500 text-xs font-normal">
                  / {translateUnit(item.unit)}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => updateQuantity(keyOf(item), -1)}
                className="w-7 h-7 bg-green-100 text-green-800 rounded-full text-base font-bold hover:bg-green-200 flex items-center justify-center"
              >
                −
              </button>
              <span className="w-6 text-center text-sm font-bold">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(keyOf(item), 1)}
                className="w-7 h-7 bg-green-800 text-white rounded-full text-base font-bold hover:bg-green-700 flex items-center justify-center"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => removeItem(keyOf(item))}
              className="text-red-400 hover:text-red-600 text-sm ml-1"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Mobile *
            </label>
            <input
              type="tel"
              name="phone"
              value={form.phone}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  phone: e.target.value.replace(/\D/g, "").slice(0, 13),
                }))
              }
              onBlur={(e) =>
                setForm((prev) => ({
                  ...prev,
                  phone: normalizePhone(e.target.value),
                }))
              }
              placeholder="01XXXXXXXXX"
              required
              className={`w-full border rounded-lg px-3 py-2 text-sm focus:outline-none ${
                form.phone.length > 0 && !isValidBDPhone(form.phone)
                  ? "border-red-500 bg-red-50"
                  : "border-gray-200 focus:border-green-500"
              }`}
            />
            {form.phone.length > 0 && !isValidBDPhone(form.phone) && (
              <p className="text-red-500 text-[10px] mt-1 font-bold">
                Enter a valid 11-digit number (starting with 01)
              </p>
            )}
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Name *
            </label>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
              required
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
            />
          </div>
        </div>
        <p className="text-[11px] text-gray-500">First choose your district and upazila, then write your address</p>
        <div
          id="loc-box"
          className={`grid grid-cols-2 gap-2 scroll-mt-24 ${
            locErr && !(form.district && form.upazila)
              ? "rounded-lg ring-2 ring-red-400 p-1"
              : ""
          }`}
        >
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              District *
            </label>
            <DistrictSearch
              districts={districts}
              value={form.district}
              onSelect={(d) => {
                setSelectedDistrictId(d.id);
                setForm((prev) => ({
                  ...prev,
                  district: d.en_name,
                  upazila: "",
                }));
              }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Upazila *
            </label>
            <UpazilaSearch
              key={selectedDistrictId ?? "none"}
              upazilas={
                selectedDistrictId ? getEnglishUpazilas(selectedDistrictId) : []
              }
              value={form.upazila}
              disabled={!selectedDistrictId}
              onSelect={(u) => setForm((prev) => ({ ...prev, upazila: u }))}
            />
          </div>
        </div>
        {locErr && !(form.district && form.upazila) && (
          <p className="text-xs text-red-600 font-medium">
            {!form.district ? "Please select your district" : "Please select your upazila / area"}
          </p>
        )}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Address *
          </label>
          <textarea
            name="address"
            value={form.address}
            onChange={handleChange}
            placeholder="House no, road, area"
            rows={2}
            required
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Note (optional)
          </label>
          <input
            type="text"
            name="customerNote"
            value={form.customerNote}
            onChange={handleChange}
            placeholder="Any special instructions"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-green-500"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-2">
            Payment Method *
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setError("");
                setForm((f) => ({ ...f, paymentMethod: "COD" }));
              }}
              className={`py-2.5 rounded-xl text-sm font-bold border-2 transition ${
                form.paymentMethod === "COD"
                  ? "bg-green-600 text-white border-green-600 shadow-sm"
                  : "border-gray-200 text-gray-500 bg-white"
              }`}
            >
              💵 Cash on Delivery
            </button>
            <button
              type="button"
              onClick={() => {
                setError("");
                setForm((f) => ({ ...f, paymentMethod: "GATEWAY" }));
              }}
              className={`py-2.5 rounded-xl text-sm font-bold border-2 transition ${
                form.paymentMethod === "GATEWAY"
                  ? "bg-green-600 text-white border-green-600 shadow-sm"
                  : "border-gray-200 text-gray-500 bg-white"
              }`}
            >
              📱 Online Payment
            </button>
          </div>
        </div>
        {form.paymentMethod === "GATEWAY" && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 space-y-3">
            <p className="text-xs font-bold text-gray-700">
              Which method did you send money through? *
            </p>
            <div className="grid grid-cols-3 gap-2">
              {["bKash", "Nagad", "Rocket"].map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setError("");
                    setForm((f) => ({ ...f, gatewayName: g }));
                  }}
                  className={`py-2 rounded-lg text-xs font-bold border-2 transition ${
                    form.gatewayName === g
                      ? "bg-green-600 text-white border-green-600 shadow-sm"
                      : "border-gray-200 text-gray-500 bg-white"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="bg-white rounded-lg p-3 border border-gray-200 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500">
                  Send Money to this number
                </p>
                <p className="font-bold text-gray-800 text-base">
                  {siteConfig.payment.bkashNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={copyNumber}
                className="bg-green-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg hover:bg-green-600 transition"
              >
                {copied ? "✅ Copied" : "Copy"}
              </button>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Transaction ID (TrxID) *
              </label>
              <input
                type="text"
                name="trxId"
                value={form.trxId}
                onChange={handleChange}
                placeholder="e.g. 8N7A6XYZ12"
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-pink-500"
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Enter the Transaction ID you received via SMS after sending
                money.
              </p>
            </div>
          </div>
        )}
        {error && <p className="text-red-500 text-sm">{error}</p>}
        <CouponBox
          en
          items={cart.map((i) => ({ productId: i.id, quantity: i.quantity, sizeId: i.sizeId ?? null }))}
          phone={form.phone}
          onChange={setCoupon}
        />
        <div className="bg-gray-50 rounded-lg p-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Product Price</span>
            <span className="font-medium">৳ {totalProductPrice}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Delivery Charge</span>
            <span className="font-medium">৳ {deliveryCharge}</span>
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Coupon discount</span>
              <span className="font-medium">- ৳ {discount}</span>
            </div>
          )}
          <div className="flex justify-between border-t pt-1 mt-1">
            <span className="font-bold text-gray-800">Total</span>
            <span className="font-bold text-green-700">
              ৳ {totalProductPrice - discount + deliveryCharge}
            </span>
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="bg-green-700 text-white w-full py-3 rounded-xl font-bold text-base hover:bg-green-600 transition disabled:opacity-50"
        >
          {loading ? "Placing order..." : "✅ Confirm Order"}
        </button>
      </form>
    </div>
  );
}
