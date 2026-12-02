import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tr, type ApiLocale } from "@/lib/apiLocale";

// অর্ডার নেওয়া চালু আছে কিনা (/admin/settings-এর মাস্টার সুইচ)
// ডাটাবেসে সমস্যা হলে true ধরা হয়, কারণ তখন অর্ডার নিজেও সেভ হবে না
export async function isOrdersEnabled(): Promise<boolean> {
  try {
    const s = await prisma.systemControlCenter.findUnique({
      where: { id: 1 },
      select: { ordersEnabled: true },
    });
    return s?.ordersEnabled ?? true;
  } catch {
    return true;
  }
}

export function ordersClosedResponse(locale: ApiLocale) {
  return NextResponse.json(
    {
      error: tr(
        locale,
        "সাময়িকভাবে অনলাইন অর্ডার বন্ধ আছে। অনুগ্রহ করে ফোন বা WhatsApp-এ অর্ডার করুন।",
        "Online ordering is temporarily closed. Please order by phone or WhatsApp.",
      ),
      ordersClosed: true,
    },
    { status: 503 },
  );
}