import { prisma } from "@/lib/prisma";
import ProductCard from "@/app/components/ProductCard";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";
import ShopCategoryNav, { CategoryBanner } from "@/app/components/ShopCategoryNav";
import { groupProductsByCategory } from "@/lib/shopGroups";

export const revalidate = 86400;
export const metadata: Metadata = {
  title: `আমাদের সকল পণ্য - মধু, ঘি, সরিষার তেল | ${siteConfig.brand.name}`,
  description: `${siteConfig.brand.name}-এর সব পণ্য একসাথে দেখুন — খাঁটি মধু, দেশি ঘি, সরিষার তেল ও চীন হাঁসের বাচ্চা, সরাসরি ${siteConfig.address.region}ের খামার থেকে।`,
  alternates: {
    canonical: "/shop",
  },
};

export default async function ShopPage() {
  const [products, systemSettings] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { images: true, category: true, sizes: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.systemControlCenter.findUnique({ where: { id: 1 } }),
  ]);
  const deliveryMode = (systemSettings?.deliveryChargeMode ?? "NORMAL") as
  "NORMAL" | "FREE" | "HALF";
  const groups = groupProductsByCategory(products, "bn");
  return (
    <div>
      <ShopCategoryNav
        crumbs={[{ label: "হোম", href: "/" }, { label: "শপ" }]}
        items={groups.map((g) => ({ id: g.id, label: g.title }))}
      />
      <div className="max-w-7xl mx-auto px-2 py-1">
      <div className="text-center mb-3">
          <h1 className="text-2xl md:text-3xl font-extrabold text-green-800">
            আমাদের সকল পণ্য
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            খামার থেকে সরাসরি আপনার কাছে
          </p>
          <div className="badge-row flex flex-wrap justify-center gap-2 md:gap-3 mt-3">
            <span className="pill-badge">✅ ১০০% খাঁটি</span>
            <span className="pill-badge">🚚 দ্রুত ডেলিভারি</span>
            <span className="pill-badge">💳 ক্যাশ অন ডেলিভারি</span>
          </div>
        </div>
        {products.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">এখনো কোনো পণ্য যোগ করা হয়নি</p>
            <p className="text-gray-500 text-sm mt-2">
              Admin panel থেকে পণ্য যোগ করুন
            </p>
          </div>
        ) : (
          <>
            {groups.map((g) => (
              <section key={g.id} id={g.id} className="scroll-mt-32 mb-6">
                <div className="text-center mb-3">
                <h2 className="pill-title">{g.title}</h2>
                </div>
                <CategoryBanner
                  images={g.banner.images}
                  text={g.banner.text}
                  link={g.banner.link}
                  linkLabel="বিস্তারিত দেখুন →"
                  alt={g.title}
                />
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {g.products.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      deliveryMode={deliveryMode}
                    />
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
