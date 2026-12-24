import { prisma } from "@/lib/prisma";
import { siteConfig } from "@/lib/siteConfig";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { safeJsonLd } from "@/lib/jsonLd";
import { cache } from "react";

export const revalidate = 3600;

const getItem = cache(async (categorySlug: string, slug: string) => {
  return prisma.fosolItem.findFirst({
    where: {
      OR: [{ slug }, { slugEn: slug }],
      isPublished: true,
      category: { slug: categorySlug, isVisible: true },
    },
    include: { category: true },
  });
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const item = await getItem(category, slug);
  if (!item) return { title: `পাওয়া যায়নি | ${siteConfig.brand.name}` };

  const title =
    item.seoTitle || `${item.title} | বাংলার ফসল | ${siteConfig.brand.name}`;
  const description =
    item.seoDescription ||
    item.content.replace(/<[^>]+>/g, "").slice(0, 160) ||
    `${item.title} — ${item.category.name}`;

  return {
    title,
    description,
    alternates: {
      canonical: `/banglar-fosol/${item.category.slug}/${item.slug}`,
      languages: {
        bn: `/banglar-fosol/${item.category.slug}/${item.slug}`,
        en: item.slugEn
          ? `/en/banglar-fosol/${item.category.slug}/${item.slugEn}`
          : `/banglar-fosol/${item.category.slug}/${item.slug}`,
      },
    },
    openGraph: {
      title: item.title,
      description,
      images: item.image
        ? [
            item.image.startsWith("http")
              ? item.image
              : `${siteConfig.domain.url}${item.image}`,
          ]
        : undefined,
    },
  };
}

export default async function FosolItemPage({
  params,
}: {
  params: Promise<{ category: string; slug: string }>;
}) {
  const { category, slug } = await params;
  const item = await getItem(category, slug);
  if (!item) notFound();

  // EN slug দিয়ে ঢুকলে সঠিক BN slug-এর পেজে পাঠানো
  if (item.slugEn === slug && item.slug !== slug) {
    redirect(
      `/banglar-fosol/${item.category.slug}/${encodeURIComponent(item.slug)}`,
    );
  }

  const pageUrl = `${siteConfig.domain.url}/banglar-fosol/${item.category.slug}/${item.slug}`;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: item.title,
    image: item.image
      ? [
          item.image.startsWith("http")
            ? item.image
            : `${siteConfig.domain.url}${item.image}`,
        ]
      : undefined,
    datePublished: item.createdAt.toISOString(),
    dateModified: item.updatedAt.toISOString(),
    author: { "@type": "Person", name: siteConfig.brand.founderNameBn },
    publisher: {
      "@type": "Organization",
      name: siteConfig.brand.name,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.domain.url}${siteConfig.domain.logo}`,
      },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "হোম",
        item: siteConfig.domain.url,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "বাংলার ফসল",
        item: `${siteConfig.domain.url}/banglar-fosol`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: item.category.name,
        item: `${siteConfig.domain.url}/banglar-fosol/${item.category.slug}`,
      },
      { "@type": "ListItem", position: 4, name: item.title, item: pageUrl },
    ],
  };

  const related = await prisma.fosolItem.findMany({
    where: {
      categoryId: item.categoryId,
      isPublished: true,
      id: { not: item.id },
    },
    take: 4,
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbSchema) }}
      />
      <div className="max-w-3xl mx-auto px-4 py-6 pt-8 md:pt-6">
        <nav className="text-sm text-gray-500 mb-4">
          <Link href="/" className="hover:text-green-700">
            হোম
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/banglar-fosol" className="hover:text-green-700">
            বাংলার ফসল
          </Link>
          <span className="mx-1.5">/</span>
          <Link
            href={`/banglar-fosol/${item.category.slug}`}
            className="hover:text-green-700"
          >
            {item.category.name}
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-gray-700 font-medium">{item.title}</span>
        </nav>

        {item.image && (
          <div className="relative w-full h-64 rounded-xl overflow-hidden mb-6">
            <Image
              src={item.image}
              alt={item.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
          {item.category.name}
        </span>
        <h1 className="text-3xl font-bold text-green-800 mt-3 mb-2">
          {item.title}
        </h1>
        {item.scientificName && (
          <p className="text-sm text-gray-500 italic mb-3">
            {item.scientificName}
          </p>
        )}

        <div className="flex flex-wrap gap-2 mb-6 text-xs">
          {item.season && (
            <span className="bg-yellow-50 text-yellow-800 border border-yellow-100 px-2 py-1 rounded-full">
              মৌসুম: {item.season}
            </span>
          )}
          {item.region && (
            <span className="bg-blue-50 text-blue-800 border border-blue-100 px-2 py-1 rounded-full">
              অঞ্চল: {item.region}
            </span>
          )}
          {item.uses && (
            <span className="bg-purple-50 text-purple-800 border border-purple-100 px-2 py-1 rounded-full">
              ব্যবহার: {item.uses}
            </span>
          )}
        </div>

        <div
          className="prose prose-green max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap"
          dangerouslySetInnerHTML={{ __html: item.content }}
        />

        {related.length > 0 && (
          <div className="mt-12 border-t border-gray-100 pt-8">
            <h2 className="text-lg font-bold text-green-900 mb-4">
              একই ক্যাটাগরির আরও
            </h2>
            {/* grid-cols-3 ব্যবহারের ফলে মোবাইল এবং ডেক্সটপ সব স্ক্রিনেই লাইনে ৩টি করে দেখাবে */}
            <div className="grid grid-cols-3 gap-3">
              {/* slice(0, 12) দিয়ে সর্বোচ্চ ১২টি আইটেম নির্দিষ্ট করা হয়েছে */}
              {related.slice(0, 12).map((r) => (
                <Link
                  key={r.id}
                  href={`/banglar-fosol/${item.category.slug}/${r.slug}`}
                  className="block px-4 py-3 rounded-xl border border-green-100 hover:bg-green-50 text-green-800 font-medium text-xs sm:text-sm text-center truncate"
                >
                  {r.title}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}


// ISR: প্রথম ভিজিটে পাতা তৈরি হয়ে ক্যাশে থাকবে
export async function generateStaticParams() {
  return [];
}
