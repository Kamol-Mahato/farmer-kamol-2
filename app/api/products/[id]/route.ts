import { getUnitToKgMultiplier } from "@/lib/unitKg";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const resolvedParams = await params;
    const productId = parseInt(resolvedParams.id);

    if (!productId) {
      return NextResponse.json({ error: "ভুল প্রোডাক্ট আইডি" }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        name: true,
        nameEn: true,
        pricePerUnit: true,
        unit: true,
        stockQty: true,
        images: true,
        discountPrice: true,
        sizes: { where: { isActive: true } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "পণ্যটি পাওয়া যায়নি" }, { status: 404 });
    }

    const query = new URL(request.url).searchParams;
    const sizeId = Number(query.get("sizeId"));
    const size = sizeId ? product.sizes.find((s) => s.id === sizeId) : null;
    if (sizeId && !size) {
      return NextResponse.json({ error: "বাছাই করা সাইজটি এখন পাওয়া যাচ্ছে না" }, { status: 404 });
    }
    const { sizes, discountPrice, ...rest } = product;
    const price = size ? size.price : product.pricePerUnit;
    const discount = size ? size.discountPrice : discountPrice;
    const stockKg = size ? size.stockKg : getUnitToKgMultiplier(product.unit);
    const label = query.get("locale") === "en" ? size?.labelEn || size?.label : size?.label;

    return NextResponse.json({
      ...rest,
      pricePerUnit: discount && discount < price ? discount : price,
      unit: label || product.unit,
      stockQty: Math.floor((product.stockQty + 1e-9) / stockKg), // কয়টা প্যাক নেওয়া যাবে
    });
  } catch (error) {
    console.error("Product fetch error:", error);
    return NextResponse.json({ error: "সার্ভার সমস্যা" }, { status: 500 });
  }
}
