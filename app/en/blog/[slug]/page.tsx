import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { isShowableImage } from "@/lib/blogImage";
import { safeJsonLd } from "@/lib/jsonLd";
import { cache } from "react";
import { siteConfig } from "@/lib/siteConfig";

export const revalidate = 86400;

// EN slug আগে; না মিললে BN slug দিয়েও খোঁজা হয় (ভাষা-সুইচ চাপলে BN slug নিয়ে আসতে পারে)
const getBlogEn = cache(async (slug: string) => {
  return (
    (await prisma.blog.findUnique({ where: { slugEn: slug } })) ??
    (await prisma.blog.findUnique({ where: { slug } }))
  );
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blog = await getBlogEn(slug);
  if (!blog || !blog.titleEn) {
    return { title: `Blog Not Found - ${siteConfig.brand.nameEn}` };
  }
  return {
    title: `${blog.titleEn} | ${siteConfig.brand.nameEn} Blog`,
    description: (blog.contentEn || "").slice(0, 160),
    alternates: {
      canonical: `/en/blog/${blog.slugEn}`,
      languages: {
        bn: `/blog/${blog.slug}`,
        en: `/en/blog/${blog.slugEn}`,
      },
    },
  };
}

export default async function BlogDetailPageEn({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const blog = await getBlogEn(slug);

  if (!blog || !blog.isPublished) {
    notFound();
  }

  // ইংরেজি লেখা এখনো নেই → 404 না দেখিয়ে BN পোস্টেই পাঠানো
  if (!blog.titleEn || !blog.contentEn || !blog.slugEn) {
    redirect(`/blog/${encodeURIComponent(blog.slug)}`);
  }

  // BN slug দিয়ে ঢুকলে সঠিক EN slug-এর পেজে পাঠানো
  if (blog.slugEn !== slug) {
    redirect(`/en/blog/${blog.slugEn}`);
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: `${siteConfig.domain.url}/en`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Blog",
        item: `${siteConfig.domain.url}/en/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: blog.titleEn,
        item: `${siteConfig.domain.url}/en/blog/${blog.slugEn}`,
      },
    ],
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: blog.titleEn,
    image: blog.image
      ? [/^https?:/.test(blog.image) ? blog.image : `${siteConfig.domain.url}${blog.image}`]
      : undefined,
    datePublished: blog.createdAt.toISOString(),
    dateModified: blog.updatedAt.toISOString(),
    author: { "@type": "Person", name: siteConfig.brand.founderName },
    publisher: {
      "@type": "Organization",
      name: siteConfig.brand.nameEn,
      logo: {
        "@type": "ImageObject",
        url: `${siteConfig.domain.url}${siteConfig.domain.logo}`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteConfig.domain.url}/en/blog/${blog.slugEn}`,
    },
  };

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
          <Link href="/en" className="hover:text-green-700">
            Home
          </Link>
          <span className="mx-1.5">/</span>
          <Link href="/en/blog" className="hover:text-green-700">
            Blog
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-gray-700 font-medium">{blog.titleEn}</span>
        </nav>
        {isShowableImage(blog.image) && (
          <div className="relative w-full h-64 rounded-xl overflow-hidden mb-6">
            <Image
              src={blog.image}
              alt={blog.titleEn}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}
        <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full">
          {blog.category}
        </span>
        <h1 className="text-3xl font-bold text-green-800 mt-3 mb-2">
          {blog.titleEn}
        </h1>
        <p className="text-gray-500 text-sm mb-6">
          {blog.createdAt.toLocaleDateString("en-US")}
        </p>
        <div
          className="rich-content prose prose-green max-w-none text-gray-700 leading-relaxed whitespace-pre-wrap"
          dangerouslySetInnerHTML={{ __html: blog.contentEn }}
        />
      </div>
    </>
  );
}


// ISR: প্রথম ভিজিটে পাতা তৈরি হয়ে ক্যাশে থাকবে
export async function generateStaticParams() {
  return [];
}
