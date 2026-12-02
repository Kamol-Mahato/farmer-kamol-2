"use client";
import { useState, useEffect } from "react";

type Category = {
  id: number;
  name: string;
  nameEn: string | null;
  slug: string;
  displayOrder: number;
  isVisible: boolean;
  bannerImages?: string[];
  bannerText?: string | null;
  bannerTextEn?: string | null;
  bannerLink?: string | null;
  _count?: { products: number };
};

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: "",
    nameEn: "",
    slug: "",
    displayOrder: "0",
    bannerImages: [] as string[],
    bannerText: "",
    bannerTextEn: "",
    bannerLink: "",
  });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function fetchCategories() {
    const res = await fetch("/api/admin/categories");
    const data = await res.json();
    if (Array.isArray(data)) setCategories(data);
    setLoading(false);
  }

  useEffect(() => {
    fetchCategories();
  }, []);

  function generateSlug(name: string) {
    return name
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^\w-]/g, "");
  }

  function handleNameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const name = e.target.value;
    setForm((prev) => ({
      ...prev,
      name,
      slug: editingId ? prev.slug : generateSlug(name),
    }));
  }

  function resetForm() {
    setForm({
      name: "",
      nameEn: "",
      slug: "",
      displayOrder: "0",
      bannerImages: [],
      bannerText: "",
      bannerTextEn: "",
      bannerLink: "",
    });
    setEditingId(null);
    setError("");
  }

  function handleEdit(cat: Category) {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      nameEn: cat.nameEn || "",
      slug: cat.slug,
      displayOrder: String(cat.displayOrder),
      bannerImages: cat.bannerImages ?? [],
      bannerText: cat.bannerText || "",
      bannerTextEn: cat.bannerTextEn || "",
      bannerLink: cat.bannerLink || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;
    const room = 3 - form.bannerImages.length;
    if (room <= 0) {
      setError("সর্বোচ্চ ৩টা ব্যানার ছবি দেওয়া যাবে");
      return;
    }
    setUploading(true);
    setError("");
    try {
      const urls: string[] = [];
      for (const file of files.slice(0, room)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("name", form.slug ? `banner-${form.slug}` : "category-banner");
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "ছবি আপলোড হয়নি");
          break;
        }
        urls.push(data.imageUrl);
      }
      if (urls.length) {
        setForm((prev) => ({
          ...prev,
          bannerImages: [...prev.bannerImages, ...urls],
        }));
      }
    } catch {
      setError("ছবি আপলোড হয়নি, আবার চেষ্টা করুন");
    } finally {
      setUploading(false);
    }
  }

  function removeBannerImage(i: number) {
    setForm((prev) => ({
      ...prev,
      bannerImages: prev.bannerImages.filter((_, idx) => idx !== i),
    }));
  }

  async function handleSubmit() {
    if (!form.name || !form.slug) {
      setError("নাম ও Slug আবশ্যক");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const url = editingId
        ? `/api/admin/categories/${editingId}`
        : "/api/admin/categories";
      const method = editingId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "সমস্যা হয়েছে");
        return;
      }
      resetForm();
      fetchCategories();
    } catch {
      setError("সমস্যা হয়েছে, আবার চেষ্টা করুন");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("এই ক্যাটাগরি মুছে ফেলতে চান?")) return;
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "মুছা যায়নি");
      return;
    }
    fetchCategories();
  }

  if (loading)
    return <div className="text-center py-20 text-gray-500">লোড হচ্ছে...</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-green-800 mb-8">
        ক্যাটাগরি ম্যানেজমেন্ট
      </h1>

      {/* ফর্ম */}
      <div className="bg-white rounded-xl shadow p-6 mb-8">
        <h2 className="text-lg font-bold text-green-700 mb-4">
          {editingId ? "ক্যাটাগরি এডিট করুন" : "নতুন ক্যাটাগরি যোগ করুন"}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              নাম (বাংলা) *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={handleNameChange}
              placeholder="যেমন: প্রাকৃতিক মধু"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Name (English)
            </label>
            <input
              type="text"
              value={form.nameEn}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, nameEn: e.target.value }))
              }
              placeholder="e.g. Natural Honey"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              Slug (URL) *
            </label>
            <input
              type="text"
              value={form.slug}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, slug: e.target.value }))
              }
              placeholder="natural-honey"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500 bg-gray-50"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">
              ক্রম (Display Order)
            </label>
            <input
              type="number"
              value={form.displayOrder}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
            />
          </div>
        </div>

        {/* শপ পেজের ক্যাটাগরি ব্যানার */}
        <div className="mt-6 border-t border-gray-100 pt-5">
          <h3 className="text-sm font-bold text-green-700 mb-1">
            শপ পেজের ব্যানার (ঐচ্ছিক)
          </h3>
          <p className="text-xs text-gray-400 mb-3">
            ১-৩টা আড়াআড়ি (landscape) ছবি, প্রস্তাবিত মাপ প্রায় ১২০০×৪০০। ছবি
            একাধিক হলে নিজে নিজে বদলাবে। ছবি ও লেখা কিছু না দিলে ব্যানার
            দেখাবে না।
          </p>
          <div className="flex flex-wrap gap-3 mb-4">
            {form.bannerImages.map((url, i) => (
              <div key={url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt=""
                  className="h-20 w-40 object-cover rounded-lg border border-gray-200"
                />
                <button
                  type="button"
                  onClick={() => removeBannerImage(i)}
                  className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-6 h-6 text-xs font-bold"
                >
                  ✕
                </button>
              </div>
            ))}
            {form.bannerImages.length < 3 && (
              <label className="h-20 w-40 flex items-center justify-center rounded-lg border-2 border-dashed border-green-300 text-green-700 text-sm font-bold cursor-pointer hover:bg-green-50">
                {uploading ? "আপলোড হচ্ছে..." : "+ ছবি যোগ করুন"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={handleBannerUpload}
                  disabled={uploading}
                />
              </label>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                ব্যানারের লেখা (বাংলা)
              </label>
              <input
                type="text"
                value={form.bannerText}
                maxLength={200}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bannerText: e.target.value }))
                }
                placeholder="যেমন: নিজ জমির সরিষা, মিলে ভাঙা, কিছু মেশানো নেই"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                Banner text (English)
              </label>
              <input
                type="text"
                value={form.bannerTextEn}
                maxLength={200}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bannerTextEn: e.target.value }))
                }
                placeholder="e.g. Our own mustard, mill-pressed, nothing added"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-gray-500 mb-1">
                ব্যানারের লিংক (ঐচ্ছিক, "/" দিয়ে শুরু)
              </label>
              <input
                type="text"
                value={form.bannerLink}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, bannerLink: e.target.value }))
                }
                placeholder="/khati-sorisha-tel (ইংরেজি পেজে নিজে /en বসবে)"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-green-500 bg-gray-50"
              />
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm mt-3">{error}</p>}

        <div className="flex gap-3 mt-5">
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-green-700 text-white px-6 py-2 rounded-lg font-bold hover:bg-green-600 transition disabled:opacity-50"
          >
            {saving ? "সংরক্ষণ হচ্ছে..." : editingId ? "আপডেট করুন" : "যোগ করুন"}
          </button>
          {editingId && (
            <button
              onClick={resetForm}
              className="bg-gray-200 text-gray-700 px-6 py-2 rounded-lg font-bold hover:bg-gray-300 transition"
            >
              বাতিল
            </button>
          )}
        </div>
      </div>

      {/* লিস্ট */}
      <div className="bg-white rounded-xl shadow p-6">
        <h2 className="text-lg font-bold text-green-700 mb-4">সব ক্যাটাগরি</h2>
        {categories.length === 0 ? (
          <p className="text-gray-400">কোনো ক্যাটাগরি নেই।</p>
        ) : (
          <div className="flex flex-col gap-3">
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="flex justify-between items-center border border-gray-100 rounded-lg px-4 py-3"
              >
                <div>
                  <p className="font-bold text-green-800">
                    {cat.name}{" "}
                    {cat.nameEn && (
                      <span className="text-gray-400 font-normal">
                        / {cat.nameEn}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400">
                    /{cat.slug} · {cat._count?.products ?? 0}টা প্রোডাক্ট
                  </p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => handleEdit(cat)}
                    className="text-green-600 hover:text-green-800 text-sm font-bold transition"
                  >
                    এডিট
                  </button>
                  <button
                    onClick={() => handleDelete(cat.id)}
                    className="text-red-400 hover:text-red-600 text-sm transition"
                  >
                    মুছুন
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
