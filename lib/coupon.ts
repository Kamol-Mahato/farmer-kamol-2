import { prisma } from "@/lib/prisma";

// কুপন যাচাই ও ছাড়ের হিসাব। ছাড় শুধু পণ্যমূল্যের উপর, ডেলিভারি চার্জে না
export async function checkCoupon(rawCode: unknown, productTotal: number, phone?: string) {
  const fail = (bn: string, en: string) => ({
    error: { bn, en },
    coupon: null,
    discount: 0,
  });

  const code = String(rawCode || "").trim().toUpperCase();
  const settings = await prisma.systemControlCenter.findUnique({
    where: { id: 1 },
    select: { enableCoupons: true },
  });
  if (!settings?.enableCoupons)
    return fail("কুপন এখন বন্ধ আছে", "Coupons are currently turned off");

  const coupon = code
    ? await prisma.coupon.findUnique({ where: { code } })
    : null;
  if (!coupon || !coupon.isActive)
    return fail("কুপন কোডটি সঠিক নয়", "Invalid coupon code");
  if (coupon.expiryDate && coupon.expiryDate < new Date())
    return fail("কুপনের মেয়াদ শেষ", "This coupon has expired");
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit)
    return fail("কুপনের ব্যবহার সীমা শেষ", "This coupon has been fully used");
  if (productTotal < coupon.minOrderAmount)
    return fail(
      `এই কুপনের জন্য কমপক্ষে ৳${coupon.minOrderAmount} এর পণ্য লাগবে`,
      `This coupon needs products worth at least ৳${coupon.minOrderAmount}`,
    );

  if (phone && (await prisma.order.count({ where: usedByPhone(coupon.id, phone) })))
    return fail(
      "এই নম্বরে কুপনটি আগে ব্যবহার হয়েছে",
      "This coupon has already been used with this number",
    );

  let discount =
    coupon.discountType === "PERCENTAGE"
      ? Math.round((productTotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  if (coupon.maxDiscount !== null)
    discount = Math.min(discount, coupon.maxDiscount);
  discount = Math.min(discount, productTotal);

  return { error: null, coupon, discount };
}
// বাতিল অর্ডার গোনা হয় না
export function usedByPhone(couponId: number, phone: string) {
  return {
    couponId,
    orderStatus: { not: "CANCELLED" as const },
    customer: { phone },
  };
}
