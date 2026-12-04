import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { getCustomerId } from "@/lib/customerAuth";
import { getApiLocale, tr } from "@/lib/apiLocale";
import { compressToWebp } from "@/lib/imageCompress";
import { checkAndIncrementRate } from "@/lib/rateLimiter";

let supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!supabase) {
    supabase = createClient(
      process.env.SUPABASE_URL ?? "",
      process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    );
  }
  return supabase;
}

const MAX_UPLOAD_SIZE = 20 * 1024 * 1024; // সেভ হবে ছোট করে, ২০০ KB লক্ষ্যে
const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET || "private-docs";
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

// ধরন অনুযায়ী কোন resize আর কোন DB ফিল্ডে বসবে
const KIND_CONFIG: Record<
  string,
  {
    width: number;
    height: number;
    fit: "inside" | "cover";
    field:
      "nidImageUrl" | "photoImageUrl" | "signatureImageUrl" | "nomineeImageUrl";
  }
> = {
  nid: { width: 1000, height: 700, fit: "inside", field: "nidImageUrl" },
  photo: { width: 300, height: 300, fit: "cover", field: "photoImageUrl" }, // পাসপোর্ট — সবসময় পুরোপুরি বর্গাকার
  signature: {
    width: 600,
    height: 300,
    fit: "inside",
    field: "signatureImageUrl",
  },
  nominee: { width: 300, height: 300, fit: "cover", field: "nomineeImageUrl" },
};

export async function POST(request: Request) {
  const locale = getApiLocale(request);
  const customerId = await getCustomerId();
  if (!customerId) {
    return NextResponse.json(
      { error: tr(locale, "লগইন করুন", "Please log in") },
      { status: 401 },
    );
  }

  const existing = await prisma.investorProfile.findUnique({
    where: { userId: customerId },
  });
  if (!existing || !existing.emailVerified) {
    return NextResponse.json(
      {
        error: tr(
          locale,
          "আগে ইমেইল ভেরিফাই করুন",
          "Please verify your email first",
        ),
      },
      { status: 400 },
    );
  }

  const rate = await checkAndIncrementRate(
    `investor-upload:${customerId}`,
    30,
    60 * 60,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: tr(
          locale,
          "অনেকবার আপলোড করা হয়েছে, কিছুক্ষণ পরে আবার চেষ্টা করুন",
          "Too many uploads, please try again later",
        ),
      },
      { status: 429 },
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const kind = formData.get("kind") as string | null;

    if (!file) {
      return NextResponse.json(
        { error: tr(locale, "কোনো ফাইল পাওয়া যায়নি", "No file was found") },
        { status: 400 },
      );
    }
    if (!kind || !KIND_CONFIG[kind]) {
      return NextResponse.json(
        { error: tr(locale, "অজানা ফাইল টাইপ", "Unknown file type") },
        { status: 400 },
      );
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "শুধুমাত্র JPG, PNG বা WEBP ছবি আপলোড করা যাবে",
            "Only JPG, PNG or WEBP images can be uploaded",
          ),
        },
        { status: 400 },
      );
    }
    if (file.size > MAX_UPLOAD_SIZE) {
      return NextResponse.json(
        {
          error: tr(
            locale,
            "ছবির সাইজ ২০ এমবি-র বেশি হতে পারবে না",
            "Image size cannot exceed 20 MB",
          ),
        },
        { status: 400 },
      );
    }

    const config = KIND_CONFIG[kind];
    const rawBuffer = Buffer.from(await file.arrayBuffer());

    let buffer: Buffer;
    try {
      buffer = await compressToWebp(rawBuffer, {
        width: config.width,
        height: config.height,
        fit: config.fit,
        maxBytes: 200 * 1024,
        scales: [1], // NID/সই এর মাপ কমবে না, শুধু কোয়ালিটি ধাপে কমবে
      });
    } catch (err) {
      console.error("Investor doc compress error:", err);
      return NextResponse.json(
        {
          error: tr(
            locale,
            "ছবিটি পড়া যাচ্ছে না, অন্য একটি ছবি দিন",
            "This image could not be read, please use another image",
          ),
        },
        { status: 400 },
      );
    }

    const stamp = Date.now();
    const filename = `investors/${kind}-${customerId}-${stamp}.webp`;

    const { error: uploadError } = await getSupabase()
    .storage.from(PRIVATE_BUCKET)
    .upload(filename, buffer, {
        contentType: "image/webp",
        upsert: true,
        cacheControl: "31536000",
      });

    if (uploadError) {
      console.error("Investor doc upload error:", uploadError);
      return NextResponse.json(
        { error: tr(locale, "আপলোড ব্যর্থ হয়েছে", "Upload failed") },
        { status: 500 },
      );
    }

    // 🔒 সরাসরি Supabase লিংক নয় — আমাদের নিজস্ব সুরক্ষিত রুটের লিংক সেভ হবে
    const url = `/api/investor/file/${customerId}/${kind}?v=${stamp}`;

    await prisma.investorProfile.update({
      where: { userId: customerId },
      data: {
        [config.field]: url,
        ...(existing.verificationStatus === "REJECTED"
          ? { verificationStatus: "PENDING", rejectionReason: null }
          : {}),
      },
    });

    return NextResponse.json({ success: true, url, field: config.field });
  } catch (error) {
    console.error("Investor doc upload API error:", error);
    return NextResponse.json(
      { error: tr(locale, "সমস্যা হয়েছে", "Something went wrong") },
      { status: 500 },
    );
  }
}
