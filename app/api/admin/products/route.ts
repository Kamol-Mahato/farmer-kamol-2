import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { verifyAdminOrAgent } from "@/lib/adminAuth";
import { sanitizeHtml } from "@/lib/sanitize";
import { sendPushToCustomers } from "@/lib/webpush";
import { submitUrls } from "@/lib/indexnow";
import { siteConfig } from "@/lib/siteConfig";
import { normalizeSizes } from "@/lib/productSizes";
import { parseVideoUrl } from "@/lib/videoUrl";

export async function GET() {
  const isAuthorized = await verifyAdminOrAgent();
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const products = await prisma.product.findMany({
      include: { category: true, images: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(products);
  } catch (error) {
    return NextResponse.json({ error: "সমস্যা হয়েছে" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const isAuthorized = await verifyAdminOrAgent();
  if (!isAuthorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    const {
      name,
      slug,
      nameEn,
      slugEn,
      nameBanglish,
      description,
      descriptionEn,
      videoUrl,
      discountPrice,
      categoryId,
      pricePerUnit,
      unit,
      stockQty,
      imageUrl,
      imageUrls,
      isFeatured,
      isTopSeller,
      isActive,
      isOutOfStockVisible,
      priceType,
      homeOrder,
      sizes,
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json(
        { error: "পণ্যের বাংলা নাম আবশ্যক" },
        { status: 400 },
      );
    }
    if (!slug || !String(slug).trim()) {
      return NextResponse.json(
        { error: "Slug আবশ্যক — English নাম লিখলে অটো তৈরি হবে" },
        { status: 400 },
      );
    }
    if (
      pricePerUnit === undefined ||
      pricePerUnit === null ||
      pricePerUnit === "" ||
      Number.isNaN(Number(pricePerUnit))
    ) {
      return NextResponse.json({ error: "মূল দাম আবশ্যক" }, { status: 400 });
    }
    if (
      stockQty === undefined ||
      stockQty === null ||
      stockQty === "" ||
      Number.isNaN(Number(stockQty))
    ) {
      return NextResponse.json({ error: "স্টক পরিমাণ আবশ্যক" }, { status: 400 });
    }

    const video = parseVideoUrl(videoUrl);
    if (!video.ok) {
      return NextResponse.json({ error: "সঠিক YouTube লিংক দিন" }, { status: 400 });
    }

    const sizeResult = normalizeSizes(sizes);

    if (sizeResult.ok === false) {
      return NextResponse.json(
        { error: sizeResult.error },
        { status: 400 },
      );
    }

    const product = await prisma.product.create({
      data: {
        name,
        slug,
        nameEn: nameEn || null,
        slugEn: slugEn || null,
        nameBanglish: nameBanglish || null,
        videoUrl: video.url,
        description: description ? sanitizeHtml(description) : description,
        descriptionEn: descriptionEn ? sanitizeHtml(descriptionEn) : null,
        categoryId: categoryId || null,
        pricePerUnit: Number(pricePerUnit),
        discountPrice: discountPrice ? Number(discountPrice) : null,
        unit,
        stockQty: Number(stockQty),
        isFeatured: Boolean(isFeatured),
        isTopSeller: Boolean(isTopSeller),
        isActive: isActive ?? true,
        isOutOfStockVisible: isOutOfStockVisible ?? true,
        priceType: priceType || "FIXED",
        sizes: sizeResult.sizes.length
          ? { create: sizeResult.sizes }
          : undefined,
        homeOrder: homeOrder ? Number(homeOrder) : null, // Fix: homeOrder যুক্ত করা হয়েছে
        images:
          imageUrls && imageUrls.length > 0
            ? {
                create: imageUrls.map((url: string, idx: number) => ({
                  imageUrl: url,
                  isPrimary: idx === 0,
                })),
              }
            : imageUrl
              ? {
                  create: {
                    imageUrl: imageUrl,
                    isPrimary: true,
                  },
                }
              : undefined,
      },
    });

    // Revalidate paths for instant updates
    revalidatePath("/");
    revalidatePath("/en");
    revalidatePath("/shop");
    revalidatePath("/en/shop");
    revalidatePath("/[landing]", "page");
    revalidatePath("/en/[landing]", "page");

    if (product.isActive) {
      sendPushToCustomers(
        "নতুন পণ্য এসেছে! 🌾",
        product.name,
        `/shop/${product.slug}`,
      ).catch((err) => console.error("Push notify error:", err));

      // IndexNow
      const urls = [`${siteConfig.domain.url}/shop/${product.slug}`];
      if (product.slugEn) {
        urls.push(`${siteConfig.domain.url}/en/shop/${product.slugEn}`);
      } else {
        urls.push(`${siteConfig.domain.url}/en/shop/${product.slug}`);
      }
      submitUrls(...urls).catch((err) =>
        console.error("IndexNow product create error:", err),
      );
    }

    return NextResponse.json(product);
  } catch (error: any) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "এই slug টি আগে থেকেই আছে" },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "সমস্যা হয়েছে" }, { status: 500 });
  }
}
