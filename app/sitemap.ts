import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { siteConfig } from "@/lib/siteConfig";
import { seoLandings } from "@/lib/seoLandings";
import { seoLandingsEn } from "@/lib/seoLandingsEn";

const BASE_URL = siteConfig.domain.url;

// স্ট্যাটিক পেজের আসল আপডেটের তারিখ। পেজের কনটেন্ট বড়ভাবে বদলালে তারিখটা বদলে দেবেন।
const SITE_STATIC_LAST_MOD = new Date("2026-11-10");
const INVEST_LAST_MOD = new Date("2026-11-10");

function fixLastMod(
  p: MetadataRoute.Sitemap[number],
): MetadataRoute.Sitemap[number] {
  if (p.url.includes("/invest/") || p.url.endsWith("/invest")) {
    return { ...p, lastModified: INVEST_LAST_MOD };
  }
  if (p.changeFrequency === "monthly" || p.changeFrequency === "yearly") {
    return { ...p, lastModified: SITE_STATIC_LAST_MOD };
  }
  return p;
}

export const revalidate = 3600; // ১ ঘণ্টা caching — প্রতিটা crawler hit-এ DB query হবে না, SEO-তে প্রভাব পড়বে না

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    ...seoLandings.map((l) => ({
      url: `${BASE_URL}/${l.slug}`,
      lastModified: new Date(l.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...seoLandingsEn.map((l) => ({
      url: `${BASE_URL}/en/${l.slug}`,
      lastModified: new Date(l.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    {
      url: `${BASE_URL}/shop`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/blog`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/return-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/development`,
      lastModified: new Date("2026-11-10"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/media/video`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/media/image`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/banglar-fosol`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/invest/livestock`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/livestock/china-hash`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/livestock/goru-palon`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/crop`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/crop/fosol-chas`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/aquaculture`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/invest/aquaculture/mach-chas`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    // ---- English pages ----
    {
      url: `${BASE_URL}/en`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 1,
    },
    {
      url: `${BASE_URL}/en/shop`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/en/about`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/en/blog`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/en/faq`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/en/privacy-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/en/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/en/return-policy`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/en/development`,
      lastModified: new Date("2026-11-10"),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/en/media/video`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/en/media/image`,
      lastModified: new Date(),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/en/banglar-fosol`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/en/invest/livestock`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/livestock/china-hash`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/livestock/goru-palon`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/crop`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/crop/fosol-chas`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/aquaculture`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/en/invest/aquaculture/mach-chas`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
  ];

  const products = await prisma.product.findMany({
    where: { isActive: true },
    select: { slug: true, updatedAt: true },
  });

  const productPages = products
    .filter((p) => p.slug && p.slug.trim() !== "")
    .flatMap((product) => [
      {
        url: `${BASE_URL}/shop/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
      {
        url: `${BASE_URL}/en/shop/${product.slug}`,
        lastModified: product.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      },
    ]);

  const posts = await prisma.blog.findMany({
    where: { isPublished: true },
    select: { slug: true, slugEn: true, updatedAt: true },
  });

  const blogPages = posts.flatMap((post) => {
    const pages = [
      {
        url: `${BASE_URL}/blog/${post.slug}`,
        lastModified: post.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      },
    ];
    // slugEn না থাকলে EN URL যোগ করা হচ্ছে না (ভাঙা লিংক এড়াতে)
    if (post.slugEn && post.slugEn.trim() !== "") {
      pages.push({
        url: `${BASE_URL}/en/blog/${post.slugEn}`,
        lastModified: post.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      });
    }
    return pages;
  });

  const contests = await prisma.contestPost.findMany({
    where: { isPublished: true },
    select: { slug: true, titleEn: true, contentEn: true, updatedAt: true },
  });

  const contestPages = [
    {
      url: `${BASE_URL}/contests`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/en/contests`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    ...contests.flatMap((c) => {
      const pages = [
        {
          url: `${BASE_URL}/contests/${c.slug}`,
          lastModified: c.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.6,
        },
      ];
      // ইংরেজি লেখা না থাকলে EN URL যোগ হবে না (ব্লগের মতোই)
      if (c.titleEn && c.contentEn) {
        pages.push({
          url: `${BASE_URL}/en/contests/${c.slug}`,
          lastModified: c.updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.6,
        });
      }
      return pages;
    }),
  ];

  const fosolCategories = await prisma.fosolCategory.findMany({
    where: { isVisible: true },
    select: { slug: true, updatedAt: true },
  });

  const fosolCategoryPages = fosolCategories.flatMap((c) => [
    {
      url: `${BASE_URL}/banglar-fosol/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/en/banglar-fosol/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
  ]);

  const fosolItems = await prisma.fosolItem.findMany({
    where: { isPublished: true },
    select: {
      slug: true,
      slugEn: true,
      updatedAt: true,
      category: { select: { slug: true } },
    },
  });

  const fosolItemPages = fosolItems.flatMap((item) => {
    const pages = [
      {
        url: `${BASE_URL}/banglar-fosol/${item.category.slug}/${item.slug}`,
        lastModified: item.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      },
    ];
    if (item.slugEn && item.slugEn.trim() !== "") {
      pages.push({
        url: `${BASE_URL}/en/banglar-fosol/${item.category.slug}/${item.slugEn}`,
        lastModified: item.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      });
    }
    return pages;
  });

  return [
    ...staticPages.map(fixLastMod),
    ...productPages,
    ...blogPages,
    ...contestPages,
    ...fosolCategoryPages,
    ...fosolItemPages,
  ];
}
