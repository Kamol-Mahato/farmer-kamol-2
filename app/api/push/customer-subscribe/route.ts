import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkIpRateLimit, getClientIp } from "@/lib/rateLimiter";

// 🔒 শুধু পরিচিত ব্রাউজার পুশ সার্ভিসের ঠিকানা নেওয়া হবে (যেন সার্ভার অন্য কোনো URL এ রিকোয়েস্ট না পাঠায়)
const ALLOWED_PUSH_HOSTS = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];

function isAllowedPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string" || endpoint.length > 1000) return false;
  try {
    const url = new URL(endpoint);
    if (url.protocol !== "https:") return false;
    return ALLOWED_PUSH_HOSTS.some(
      (h) => url.hostname === h || url.hostname.endsWith(`.${h}`),
    );
  } catch {
    return false;
  }
}

// ✅ কোনো লগইন লাগবে না — যেকোনো visitor subscribe করতে পারবে
export async function POST(req: Request) {
  try {
    const ipCheck = await checkIpRateLimit(getClientIp(req), 20, 60 * 60);
    if (!ipCheck.allowed) {
      return NextResponse.json(
        { error: "অনেকবার চেষ্টা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন" },
        { status: 429 },
      );
    }

    const body = await req.json();
    const { endpoint, keys } = body;

    if (
      !isAllowedPushEndpoint(endpoint) ||
      typeof keys?.p256dh !== "string" ||
      typeof keys?.auth !== "string" ||
      keys.p256dh.length > 200 ||
      keys.auth.length > 100
    ) {
      return NextResponse.json(
        { error: "অসম্পূর্ণ subscription তথ্য" },
        { status: 400 },
      );
    }

    await prisma.customerPushSubscription.upsert({
      where: { endpoint },
      update: { p256dh: keys.p256dh, auth: keys.auth },
      create: { endpoint, p256dh: keys.p256dh, auth: keys.auth },
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Customer push subscribe error:", err);
    return NextResponse.json({ error: "সমস্যা হয়েছে" }, { status: 500 });
  }
}
