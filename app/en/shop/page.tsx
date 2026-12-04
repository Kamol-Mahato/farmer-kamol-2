import { prisma } from "@/lib/prisma";
import ProductCard from "@/app/en/components/ProductCard";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/siteConfig";
import ShopCategoryNav, { CategoryBanner } from "@/app/components/ShopCategoryNav";
import { groupProductsByCategory } from "@/lib/shopGroups";


export const revalidate = 86400;

export const metadata: Metadata = {
  title: `All Products - Honey, Ghee, Mustard Oil | ${siteConfig.brand.nameEn}`,
  description: `Browse all ${siteConfig.brand.nameEn} products — pure honey, homemade ghee, mustard oil, and Muscovy ducks, delivered straight from our farm in ${siteConfig.address.regionEn}.`,
  alternates: {
    canonical: "/en/shop",
    languages: {
      bn: "/shop",
      en: "/en/shop",
    },
  },
};

export default async function ShopPage() {
  const products = await prisma.product.findMany({
    where: { isActive: true },
    include: { images: true, category: true, sizes: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  const systemSettings = await prisma.systemControlCenter.findUnique({
    where: { id: 1 },
  });
  const deliveryMode = (systemSettings?.deliveryChargeMode ?? "NORMAL") as
  "NORMAL" | "FREE" | "HALF";
  const groups = groupProductsByCategory(products, "en");
  return (
    <div>
      <ShopCategoryNav
        crumbs={[{ label: "Home", href: "/en" }, { label: "Shop" }]}
        items={groups.map((g) => ({ id: g.id, label: g.title }))}
      />
      <div className="max-w-7xl mx-auto px-2 py-1">
      <div className="text-center mb-3">
          <h1 className="text-2xl md:text-3xl font-extrabold text-green-800">
            All Our Products
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Straight from the farm to you
          </p>
          <div className="badge-row flex flex-wrap justify-center gap-2 md:gap-3 mt-3">
            <span className="pill-badge">✅ 100% Pure</span>
            <span className="pill-badge">🚚 Fast Delivery</span>
            <span className="pill-badge">💳 Cash on Delivery</span>
          </div>
        </div>
        {products.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No products added yet</p>
            <p className="text-gray-500 text-sm mt-2">
              Add products from the admin panel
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
                  linkLabel="View details →"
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
