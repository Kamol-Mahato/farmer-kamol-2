import { revalidatePath } from "next/cache";
import { purgeCloudflareCache } from "@/lib/cloudflare";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { tr, type ApiLocale } from "@/lib/apiLocale";
import { getRedis } from "@/lib/rateLimiter";
import { sendTelegramAlert } from "@/lib/telegram";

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

// ব্যানারের জন্য: মান ৩০ সেকেন্ড মেমোরিতে রাখা হয়, যাতে প্রতি পেজ ভিউতে DB ধরা না লাগে।
// অর্ডার API এটা ব্যবহার করে না — তারা সবসময় সরাসরি isOrdersEnabled() দিয়ে DB থেকে দেখে।
const ORDERS_CACHE_TTL_MS = 30_000;
const gateCache = globalThis as unknown as {
  __ordersGate?: { value: boolean; at: number };
};

export async function isOrdersEnabledCached(): Promise<boolean> {
  const c = gateCache.__ordersGate;
  if (c && Date.now() - c.at < ORDERS_CACHE_TTL_MS) return c.value;
  const value = await isOrdersEnabled();
  gateCache.__ordersGate = { value, at: Date.now() };
  return value;
}

export function clearOrdersGateCache() {
  gateCache.__ordersGate = undefined;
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
// ১০ মিনিটে এই সংখ্যক অর্ডার এলে Telegram সতর্কবার্তা (সংখ্যা বদলাতে চাইলে এখানে)
const SPIKE_LIMIT = 10;
const SPIKE_WINDOW_SECONDS = 10 * 60;

// প্রতিটি নতুন অর্ডারের পর কল হয়; কাউকে আটকায় না, শুধু সতর্ক করে
export async function trackOrderSpike() {
  try {
    const redis = getRedis();
    const bucket = Math.floor(Date.now() / (SPIKE_WINDOW_SECONDS * 1000));
    const key = `orderspike:${bucket}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, SPIKE_WINDOW_SECONDS * 2);
    if (count === SPIKE_LIMIT) {
      await sendTelegramAlert(
        `🚨 <b>অস্বাভাবিক অর্ডার!</b>\n\n` +
          `গত ১০ মিনিটে ${SPIKE_LIMIT}টির বেশি অর্ডার এসেছে। ফেক অর্ডার হতে পারে।\n` +
          `সন্দেহ হলে /admin/settings থেকে "অর্ডার নেওয়া চালু" অফ করে দিন।`,
      );
    }
  } catch {
    // সতর্কবার্তা ফেইল হলেও অর্ডার আটকাবে না
  }
}

// অর্ডারের পর কোনো পণ্যের স্টক শেষ হলে তবেই পেজ ও Cloudflare ক্যাশ রিফ্রেশ
export async function refreshIfSoldOut(productIds: number[]) {
  try {
    const soldOut = await prisma.product.count({
      where: { id: { in: productIds }, stockQty: { lte: 0 } },
    });
    if (!soldOut) return;
    for (const path of ["/", "/en", "/shop", "/en/shop"]) revalidatePath(path);
    for (const path of ["/shop/[slug]", "/en/shop/[slug]", "/[landing]", "/en/[landing]"]) {
      revalidatePath(path, "page");
    }
    await purgeCloudflareCache();
  } catch (error) {
    console.error("STOCK REFRESH ERROR:", error); // অর্ডার যেন আটকে না যায়
  }
}
