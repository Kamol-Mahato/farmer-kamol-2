import { refreshIfSoldOut } from "@/lib/orderGate";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getBangladeshDayBoundaries,
  calculateDeliveryCharge,
  getUnitToKgMultiplier,
} from "@/lib/orderUtils";
import { sendTelegramAlert, escapeHtml } from "@/lib/telegram";
import { generateCustomId } from "@/lib/orderIdUtils";
import {
  isOrdersEnabled,
  ordersClosedResponse,
  trackOrderSpike,
} from "@/lib/orderGate";
import { sendPushToAdmin } from "@/lib/webpush";
import { checkRateLimit, recordFailedAttempt } from "@/lib/rateLimiter";
import { signOrderPhoneToken } from "@/lib/orderPhoneToken";
import { getApiLocale, tr } from "@/lib/apiLocale";

export async function POST(request: Request) {
  const locale = getApiLocale(request);
  try {
    if (!(await isOrdersEnabled())) {
      return ordersClosedResponse(locale);
    }
    const body = await request.json();
    const {
      name,
      phone,
      address,
      items,
      customerNote,
      districtId,
      paymentMethod,
      gatewayName,
      trxId,
    } = body;
    if (
      !name ||
      !phone ||
      !address ||
      !Array.isArray(items) ||
      items.length === 0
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

    const productIds = items.map((i: { productId: number }) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== items.length) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "এক বা একাধিক পণ্য খুঁজে পাওয়া যায়নি",
            "One or more products were not found",
          ),
        },
        { status: 404 },
      );
    }

    for (const item of items) {
      const product = products.find((p) => p.id === item.productId);
      const stockDeduction =
        item.quantity * getUnitToKgMultiplier(product?.unit || "কেজি");
      if (!product || product.stockQty < stockDeduction) {
        return NextResponse.json(
          {
            error: tr(
              locale,
              `দুঃখিত, "${product?.name}" এর পর্যাপ্ত স্টক নেই। উপলব্ধ স্টক: ${product?.stockQty ?? 0} কেজি`,
              `Sorry, there is not enough stock for "${product?.nameEn || product?.name}". Available stock: ${product?.stockQty ?? 0} kg`,
            ),
          },
          { status: 400 },
        );
      }
    }

    const totalProductPrice = items.reduce(
      (sum: number, item: { productId: number; quantity: number }) => {
        const product = products.find((p) => p.id === item.productId)!;
        return sum + product.pricePerUnit * item.quantity;
      },
      0,
    );
    const totalQuantity = items.reduce(
      (sum: number, item: { quantity: number }) => sum + item.quantity,
      0,
    );
    const deliveryCharge = await calculateDeliveryCharge(
      districtId,
      totalQuantity,
    );
    const finalCodAmount = totalProductPrice + deliveryCharge;

    const result = await prisma.$transaction(async (tx) => {
      let customer = await tx.user.findUnique({ where: { phone } });
      if (!customer) {
        customer = await tx.user.create({
          data: { phone, name: finalName, role: "CUSTOMER" },
        });
      }

      const { start, end } = getBangladeshDayBoundaries();
      const todayCount = await tx.order.count({
        where: { createdAt: { gte: start, lt: end } },
      });
      const dailySeq = todayCount + 1;

      const order = await tx.order.create({
        data: {
          customerId: customer.id,
          createdById: customer.id,
          deliveryAddress: finalAddress,
          customerNote: finalNote,
          totalProductPrice,
          deliveryCharge,
          finalCodAmount,
          orderStatus: "PENDING",
          paymentMethod,
          paymentStatus: "PENDING",
          gatewayName: paymentMethod === "GATEWAY" ? gatewayName : null,
          gatewayTxnId:
            paymentMethod === "GATEWAY" ? String(trxId).trim() : null,
          dailySeq,
          orderItems: {
            create: items.map(
              (item: { productId: number; quantity: number }) => {
                const product = products.find((p) => p.id === item.productId)!;
                return {
                  productId: item.productId,
                  quantity: item.quantity,
                  finalPrice: product.pricePerUnit * item.quantity,
                };
              },
            ),
          },
        },
      });

      for (const item of items) {
        const product = products.find((p) => p.id === item.productId)!;
        const stockDeduction =
          item.quantity * getUnitToKgMultiplier(product.unit);
        await tx.product.update({
          where: { id: item.productId },
          data: { stockQty: { decrement: stockDeduction } },
        });
      }

      return order;
    });
    if (paymentMethod === "GATEWAY") {
      await sendTelegramAlert(
        `🟡 <b>নতুন পেমেন্ট রিসিভড! (কার্ট)</b>\n\n` +
          `👤 কাস্টমার: ${finalName}\n` +
          `📞 ফোন: ${phone}\n` +
          `💳 মাধ্যম: ${gatewayName}\n` +
          `🔢 TrxID: ${trxId}\n` +
          `💰 মোট বিল: ৳ ${finalCodAmount}\n\n` +
          `অর্ডার ${generateCustomId(result.createdAt, result.dailySeq)} — পেমেন্ট কনফার্ম করতে অ্যাডমিন প্যানেলে যান।`,
      );
    }
    await trackOrderSpike();
    await refreshIfSoldOut(items.map((i: { productId: number }) => i.productId));
    // ✅ COD অর্ডারেও Telegram অ্যালার্ট — /admin/settings-এর টগল অন থাকলে
    if (paymentMethod !== "GATEWAY") {
      const tgSettings = await prisma.systemControlCenter.findUnique({
        where: { id: 1 },
      });
      if (tgSettings?.notifyAllOrdersTelegram ?? true) {
        await sendTelegramAlert(
          `🟢 <b>নতুন অর্ডার (COD, কার্ট)</b>\n\n` +
            `🆔 ${generateCustomId(result.createdAt, result.dailySeq)}\n` +
            `👤 কাস্টমার: ${escapeHtml(finalName)}\n` +
            `📞 ফোন: ${phone}\n` +
            `📍 ঠিকানা: ${escapeHtml(finalAddress)}\n` +
            `📦 পণ্য: ${items.length} ধরনের, মোট ${totalQuantity} টি\n` +
            `💰 মোট বিল: ৳ ${finalCodAmount}`,
        );
      }
    }

    // ✅ Admin-এর ফোনে push notification
    await sendPushToAdmin(
      "🛒 নতুন অর্ডার এসেছে!",
      `${finalName} — ৳ ${finalCodAmount} (COD)`,
      "/admin/orders",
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

    return NextResponse.json({ success: true, orderId: result.id });
  } catch (error: any) {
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
    console.error("CRITICAL CART ORDER API ERROR ->", error);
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
