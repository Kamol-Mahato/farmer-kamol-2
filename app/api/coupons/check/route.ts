import { NextResponse } from "next/server";
import { checkCoupon } from "@/lib/coupon";
import { priceOrderLines } from "@/lib/orderGate";
import { getApiLocale, tr } from "@/lib/apiLocale";
import { prisma } from "@/lib/prisma";
import { checkAndIncrementRate, getClientIp } from "@/lib/rateLimiter";

// অর্ডারের আগে কাস্টমারকে ছাড় দেখানোর জন্য। দাম সার্ভারেই হিসাব হয়
// অর্ডার/কার্ট পেজে কুপনের ঘর দেখানো হবে কিনা
export async function GET() {
  try {
    const settings = await prisma.systemControlCenter.findUnique({
      where: { id: 1 },
      select: { enableCoupons: true },
    });
    if (!settings?.enableCoupons) return NextResponse.json({ available: false });
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        OR: [{ expiryDate: null }, { expiryDate: { gt: new Date() } }],
      },
      select: { usageLimit: true, usedCount: true },
    });
    return NextResponse.json({
      available: coupons.some(
        (c) => c.usageLimit === null || c.usedCount < c.usageLimit,
      ),
    });
  } catch {
    return NextResponse.json({ available: false });
  }
}

export async function POST(request: Request) {
  const locale = getApiLocale(request);
  try {
    // কোড আন্দাজ করে বের করা ঠেকাতে: ১০ মিনিটে ২০ বার
    const rate = await checkAndIncrementRate(
      `coupon:${getClientIp(request)}`,
      20,
      600,
    );
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পর আবার করুন",
            "Too many attempts, please try again later",
          ),
        },
        { status: 429 },
      );
    }

    const { code, items, phone } = await request.json();
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: tr(locale, "কোনো পণ্য নেই", "No products") },
        { status: 400 },
      );
    }
    const priced = await priceOrderLines(items);
    if (priced.error) {
      const { bn, en, status } = priced.error;
      return NextResponse.json({ error: tr(locale, bn, en) }, { status });
    }
    const total = priced.lines.reduce((sum, l) => sum + l.lineTotal, 0);
    const result = await checkCoupon(code, total, String(phone || ""));
    if (result.error) {
      return NextResponse.json(
        { error: tr(locale, result.error.bn, result.error.en) },
        { status: 400 },
      );
    }
    return NextResponse.json({
      code: result.coupon.code,
      discount: result.discount,
      productTotal: total,
    });
  } catch (error) {
    console.error("COUPON CHECK ERROR:", error);
    return NextResponse.json(
      { error: tr(locale, "সমস্যা হয়েছে", "Something went wrong") },
      { status: 500 },
    );
  }
}