import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAdminOnly } from "@/lib/adminAuth";

const deny = () => NextResponse.json({ error: "অনুমতি নেই" }, { status: 401 });
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });

export async function GET() {
  if (!(await verifyAdminOnly())) return deny();
  const coupons = await prisma.coupon.findMany({ orderBy: { id: "desc" } });
  return NextResponse.json(coupons);
}

export async function POST(request: Request) {
  if (!(await verifyAdminOnly())) return deny();
  try {
    const b = await request.json();
    const code = String(b.code || "").trim().toUpperCase();
    const discountType = b.discountType === "PERCENTAGE" ? "PERCENTAGE" : "FIXED";
    const discountValue = Number(b.discountValue);
    const minOrderAmount = Number(b.minOrderAmount || 0);
    const maxDiscount = b.maxDiscount ? Number(b.maxDiscount) : null;
    const usageLimit = b.usageLimit ? Number(b.usageLimit) : null;
    // মেয়াদের দিনের শেষ পর্যন্ত (বাংলাদেশ সময়)
    const expiryDate = b.expiryDate
      ? new Date(`${b.expiryDate}T23:59:59+06:00`)
      : null;

    if (!/^[A-Z0-9]{3,20}$/.test(code))
      return fail("কোড হবে ৩-২০ অক্ষরের, শুধু ইংরেজি অক্ষর ও সংখ্যা");
    if (!(discountValue > 0)) return fail("ছাড়ের পরিমাণ দিন");
    if (discountType === "PERCENTAGE" && discountValue > 100)
      return fail("শতাংশ ১০০-এর বেশি হতে পারে না");
    if (!(minOrderAmount >= 0)) return fail("ন্যূনতম অর্ডার ঠিক নেই");
    if (maxDiscount !== null && !(maxDiscount > 0))
      return fail("সর্বোচ্চ ছাড় ঠিক নেই");
    if (usageLimit !== null && !(Number.isInteger(usageLimit) && usageLimit > 0))
      return fail("ব্যবহারের সীমা ঠিক নেই");

    if (await prisma.coupon.findUnique({ where: { code } }))
      return fail("এই কোড আগে থেকেই আছে");

    const coupon = await prisma.coupon.create({
      data: {
        code,
        discountType,
        discountValue,
        minOrderAmount,
        maxDiscount: discountType === "PERCENTAGE" ? maxDiscount : null,
        usageLimit,
        expiryDate,
      },
    });
    return NextResponse.json(coupon);
  } catch (error) {
    console.error("COUPON CREATE ERROR:", error);
    return fail("সংরক্ষণ করা যায়নি", 500);
  }
}

// চালু/বন্ধ
export async function PATCH(request: Request) {
  if (!(await verifyAdminOnly())) return deny();
  try {
    const { id, isActive } = await request.json();
    await prisma.coupon.update({
      where: { id: Number(id) },
      data: { isActive: Boolean(isActive) },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("COUPON UPDATE ERROR:", error);
    return fail("আপডেট করা যায়নি", 500);
  }
}

// শুধু অব্যবহৃত কুপন ডিলিট করা যাবে, যাতে পুরনো অর্ডারের হিসাব থাকে
export async function DELETE(request: Request) {
  if (!(await verifyAdminOnly())) return deny();
  try {
    const id = Number(new URL(request.url).searchParams.get("id"));
    const result = await prisma.coupon.deleteMany({
      where: { id, usedCount: 0, orders: { none: {} } },
    });
    if (result.count === 0)
      return fail("ব্যবহৃত কুপন ডিলিট করা যাবে না, বন্ধ করে রাখুন");
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("COUPON DELETE ERROR:", error);
    return fail("ডিলিট করা যায়নি", 500);
  }
}