import { priceOrderLines } from "@/lib/orderGate";
import { refreshIfSoldOut } from "@/lib/orderGate";
import { prisma } from "@/lib/prisma";
import { checkCoupon, usedByPhone } from "@/lib/coupon";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { verifySession } from "@/lib/session";
import { sendTelegramAlert, escapeHtml } from "@/lib/telegram";
import { sendPushToAdmin } from "@/lib/webpush";
import {
  getBangladeshDayBoundaries,
  calculateDeliveryCharge,
  getUnitToKgMultiplier,
} from "@/lib/orderUtils";
import { checkRateLimit, recordFailedAttempt } from "@/lib/rateLimiter";
import { signOrderPhoneToken } from "@/lib/orderPhoneToken";
import { getApiLocale, tr } from "@/lib/apiLocale";
import { generateCustomId } from "@/lib/orderIdUtils";
import {
  isOrdersEnabled,
  ordersClosedResponse,
  trackOrderSpike,
} from "@/lib/orderGate";

// ✅ agent_session কুকি থাকলে (এবং valid AGENT হলে) সেই agent-এর ID রিটার্ন করে
async function resolveAgentId(): Promise<number | null> {
  const cookieStore = await cookies();
  const agentCookie = cookieStore.get("agent_session");
  if (!agentCookie) return null;
  const data = await verifySession(agentCookie.value);
  const uid = (data?.id as number) ?? null;
  if (!uid) return null;
  const agentUser = await prisma.user.findUnique({ where: { id: uid } });
  if (!agentUser || !agentUser.isActive || agentUser.role !== "AGENT")
    return null;
  return agentUser.id;
}

export async function POST(request: Request) {
  const locale = getApiLocale(request);
  try {
    if (!(await isOrdersEnabled()) && !(await resolveAgentId())) {
      return ordersClosedResponse(locale);
    }
    const body = await request.json();
    const {
      name,
      phone,
      address,
      productId,
      quantity,
      sizeId,
      customerNote,
      districtId,
      paymentMethod,
      gatewayName,
      trxId,
      couponCode,
    } = body;

    if (
      !name ||
      !phone ||
      !address ||
      !productId ||
      !quantity ||
      quantity < 1
    ) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "সব তথ্য সঠিকভাবে দিন",
            "Please fill in all the details correctly",
          ),
        },
        { status: 400 },
      );
    }

    // 🔒 Name / Address / Note — length + < > ব্লক
    const safeName = String(name).trim();
    const safeAddress = String(address).trim();
    const rawNote = customerNote != null ? String(customerNote).trim() : "";

    if (safeName.length < 2 || safeName.length > 50) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "নাম ২ থেকে ৫০ অক্ষরের মধ্যে হতে হবে",
            "Name must be between 2 and 50 characters",
          ),
        },
        { status: 400 },
      );
    }
    if (safeAddress.length < 10 || safeAddress.length > 300) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "ঠিকানা ১০ থেকে ৩০০ অক্ষরের মধ্যে হতে হবে",
            "Address must be between 10 and 300 characters",
          ),
        },
        { status: 400 },
      );
    }
    if (rawNote.length > 500) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "নোট সর্বোচ্চ ৫০০ অক্ষর হতে পারবে",
            "Note can be at most 500 characters",
          ),
        },
        { status: 400 },
      );
    }
    // < > ব্লক — XSS ঠেকাতে
    if (
      /[<>]/.test(safeName) ||
      /[<>]/.test(safeAddress) ||
      /[<>]/.test(rawNote)
    ) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "নাম/ঠিকানা/নোটে < বা > ব্যবহার করা যাবে না",
            "The characters < and > are not allowed in name, address or note",
          ),
        },
        { status: 400 },
      );
    }

    const finalName = safeName;
    const finalAddress = safeAddress;
    const finalNote = rawNote || null;

    // 🔒 একই ফোন নম্বর থেকে বারবার অর্ডার (spam) ঠেকাতে rate limit
    const rateCheck = await checkRateLimit(`order:${phone}`);
    if (!rateCheck.allowed) {
      const minutes = Math.ceil((rateCheck.remainingMs || 0) / 60000);
      return NextResponse.json(
        {
          error: tr(
            locale,
            `অনেকবার অর্ডার চেষ্টা হয়েছে। ${minutes} মিনিট পর আবার চেষ্টা করুন।`,
            `Too many order attempts. Please try again in ${minutes} minute(s).`,
          ),
        },
        { status: 429 },
      );
    }
    await recordFailedAttempt(`order:${phone}`);

    // ✅ পেমেন্ট পদ্ধতি বাধ্যতামূলক
    if (
      !paymentMethod ||
      (paymentMethod !== "COD" && paymentMethod !== "GATEWAY")
    ) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "পেমেন্ট পদ্ধতি বেছে নিন",
            "Please choose a payment method",
          ),
        },
        { status: 400 },
      );
    }

    // ✅ Online পেমেন্ট হলে gatewayName + trxId বাধ্যতামূলক
    if (paymentMethod === "GATEWAY") {
      if (!gatewayName || !trxId || !String(trxId).trim()) {
        return NextResponse.json(
          {
            error: tr(
              locale,
              "অনলাইন পেমেন্টের জন্য মাধ্যম ও Transaction ID দিন",
              "For online payment, please provide the payment method and Transaction ID",
            ),
          },
          { status: 400 },
        );
      }

      // ✅ Duplicate TrxID চেক (আগেই কেউ এই TrxID ব্যবহার করেছে কিনা)
      const existingTrx = await prisma.order.findUnique({
        where: { gatewayTxnId: String(trxId).trim() },
      });
      if (existingTrx) {
        return NextResponse.json(
          {
            error: tr(
              locale,
              "এই Transaction ID দিয়ে আগেই একটি অর্ডার করা হয়েছে। সঠিক TrxID দিন।",
              "An order has already been placed with this Transaction ID. Please enter the correct TrxID.",
            ),
          },
          { status: 409 },
        );
      }
    }

    const priced = await priceOrderLines([{ productId, quantity, sizeId }]);
    if (priced.error) {
      const { bn, en, status } = priced.error;
      return NextResponse.json({ error: tr(locale, bn, en) }, { status });
    }
    const line = priced.lines[0];
    const product = line.product;
    const stockDeduction = line.deductKg;
    const totalProductPrice = line.lineTotal;
    const deliveryCharge = await calculateDeliveryCharge(districtId, quantity);
    let discountAmount = 0;
    let coupon = null;
    if (couponCode) {
      const checked = await checkCoupon(couponCode, totalProductPrice, phone);
      if (checked.error) {
        return NextResponse.json(
          { error: tr(locale, checked.error.bn, checked.error.en) },
          { status: 400 },
        );
      }
      coupon = checked.coupon;
      discountAmount = checked.discount;
    }
    const finalCodAmount = totalProductPrice - discountAmount + deliveryCharge;

    const agentId = await resolveAgentId();

    const result = await prisma.$transaction(async (tx) => {
      let customer = await tx.user.findUnique({
        where: { phone },
      });
      if (!customer) {
        customer = await tx.user.create({
          data: {
            phone,
            name: finalName,
            role: "CUSTOMER",
          },
        });
      }

      // ✅ আজকে (বাংলাদেশ সময় অনুযায়ী) এখন পর্যন্ত কতগুলো অর্ডার হয়েছে, তার ভিত্তিতে দৈনিক ক্রম নম্বর
      const { start, end } = getBangladeshDayBoundaries();
      const todayCount = await tx.order.count({
        where: { createdAt: { gte: start, lt: end } },
      });
      const dailySeq = todayCount + 1;

      // একসাথে অনেকে অর্ডার করলেও ব্যবহার সীমা যেন না পেরোয়
      if (coupon) {
        const claimed = await tx.coupon.updateMany({
          where: {
            id: coupon.id,
            isActive: true,
            ...(coupon.usageLimit !== null
              ? { usedCount: { lt: coupon.usageLimit } }
              : {}),
          },
          data: { usedCount: { increment: 1 } },
        });
        if (claimed.count === 0) throw new Error("COUPON_USED_UP");
        if (await tx.order.count({ where: usedByPhone(coupon.id, phone) }))
          throw new Error("COUPON_PHONE_USED");
      }

      const order = await tx.order.create({
        data: {
          customerId: customer.id,
          createdById: agentId ?? customer.id,
          orderSource: agentId ? "AGENT_MANUAL" : "WEBSITE",
          deliveryAddress: finalAddress,
          customerNote: finalNote,
          totalProductPrice,
          deliveryCharge,
          discountAmount,
          couponId: coupon?.id ?? null,
          finalCodAmount,
          orderStatus: "PENDING",
          paymentMethod,
          paymentStatus: "PENDING",
          gatewayName: paymentMethod === "GATEWAY" ? gatewayName : null,
          gatewayTxnId:
            paymentMethod === "GATEWAY" ? String(trxId).trim() : null,
          dailySeq,
          orderItems: {
            create: {
              productId,
              quantity,
              finalPrice: totalProductPrice,
              sizeLabel: line.sizeLabel,
              sizeStockKg: line.sizeStockKg,
            },
          },
        },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          stockQty: {
            decrement: stockDeduction,
          },
        },
      });

      return order;
    });

    // ✅ Online Payment (GATEWAY) হলে Telegram এ এডমিনকে নোটিফিকেশন পাঠানো
    if (paymentMethod === "GATEWAY") {
      await sendTelegramAlert(
        `🟡 <b>নতুন পেমেন্ট রিসিভড!</b>\n\n` +
          `👤 কাস্টমার: ${finalName}\n` +
          `📞 ফোন: ${phone}\n` +
          `💳 মাধ্যম: ${gatewayName}\n` +
          `🔢 TrxID: ${trxId}\n` +
          `💰 মোট বিল: ৳ ${finalCodAmount}\n\n` +
          `অর্ডার ${generateCustomId(result.createdAt, result.dailySeq)} — পেমেন্ট কনফার্ম করতে অ্যাডমিন প্যানেলে যান।`,
      );
    }

    await trackOrderSpike();
    await refreshIfSoldOut([productId]);
    // ✅ COD অর্ডারেও Telegram অ্যালার্ট — /admin/settings-এর টগল অন থাকলে
    if (paymentMethod !== "GATEWAY") {
      const tgSettings = await prisma.systemControlCenter.findUnique({
        where: { id: 1 },
      });
      if (tgSettings?.notifyAllOrdersTelegram ?? true) {
        await sendTelegramAlert(
          `🟢 <b>নতুন অর্ডার (COD)</b>\n\n` +
            `🆔 ${generateCustomId(result.createdAt, result.dailySeq)}\n` +
            `👤 কাস্টমার: ${escapeHtml(finalName)}\n` +
            `📞 ফোন: ${phone}\n` +
            `📍 ঠিকানা: ${escapeHtml(finalAddress)}\n` +
            `📦 পণ্য: ${escapeHtml(product.name)}${line.sizeLabel ? ` (${escapeHtml(line.sizeLabel)})` : ""} × ${quantity}\n` +
            `💰 মোট বিল: ৳ ${finalCodAmount}`,
        );
      }
    }

    // ✅ Admin-এর ফোনে push notification
    await sendPushToAdmin(
      "🛒 নতুন অর্ডার এসেছে!",
      `${finalName} — ৳ ${finalCodAmount} (COD)`,
      undefined,
      { orderId: result.id, name: finalName, amount: finalCodAmount },
    );
    const cookieStore2 = await cookies();
    cookieStore2.set("order_phone_token", await signOrderPhoneToken(phone), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 60,
      path: "/",
    });

    return NextResponse.json({
      success: true,
      orderId: result.id,
      customId: generateCustomId(result.createdAt, result.dailySeq),
    });
  } catch (error: any) {
    if (error?.message === "COUPON_PHONE_USED") {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "এই নম্বরে কুপনটি আগে ব্যবহার হয়েছে",
            "This coupon has already been used with this number",
          ),
        },
        { status: 409 },
      );
    }
    if (error?.message === "COUPON_USED_UP") {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "কুপনের ব্যবহার সীমা শেষ",
            "This coupon has been fully used",
          ),
        },
        { status: 409 },
      );
    }
    // ✅ Race condition এ একই সময়ে দুজন একই TrxID দিলে DB unique constraint ধরবে
    if (
      error?.code === "P2002" &&
      error?.meta?.target?.includes("gatewayTxnId")
    ) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "এই Transaction ID দিয়ে আগেই একটি অর্ডার করা হয়েছে। সঠিক TrxID দিন।",
            "An order has already been placed with this Transaction ID. Please enter the correct TrxID.",
          ),
        },
        { status: 409 },
      );
    }
    console.error("CRITICAL ORDER API ERROR DETAILS ->", error);
    return NextResponse.json(
      {
        error: tr(
          locale,
          "ডাটাবেস বা সার্ভারে সমস্যা হয়েছে",
          "A database or server error occurred",
        ),
      },
      { status: 500 },
    );
  }
}
