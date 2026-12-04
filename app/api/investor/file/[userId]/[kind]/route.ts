import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getCustomerId } from "@/lib/customerAuth";
import { verifyAdminOrAgent } from "@/lib/adminAuth";

const PRIVATE_BUCKET = process.env.SUPABASE_PRIVATE_BUCKET || "private-docs";
const KINDS = ["nid", "photo", "signature", "nominee"];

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

// 🔒 বিনিয়োগকারীর NID/ছবি/সই — শুধু ছবির মালিক নিজে অথবা অ্যাডমিন/এজেন্ট দেখতে পারবে
export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string; kind: string }> },
) {
  const { userId, kind } = await params;
  const uid = Number(userId);
  const v = new URL(request.url).searchParams.get("v") ?? "";

  if (
    !Number.isInteger(uid) ||
    uid <= 0 ||
    !KINDS.includes(kind) ||
    !/^\d{10,15}$/.test(v)
  ) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const customerId = await getCustomerId();
  const isOwner = customerId !== null && customerId === uid;
  if (!isOwner) {
    const admin = await verifyAdminOrAgent();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // নতুন আপলোড .webp; সরানো পুরনো ফাইল .jpg হতে পারে
  for (const ext of ["webp", "jpg"]) {
    const { data, error } = await getSupabase()
      .storage.from(PRIVATE_BUCKET)
      .download(`investors/${kind}-${uid}-${v}.${ext}`);

    if (!error && data) {
      return new NextResponse(data, {
        headers: {
          "Content-Type":
            data.type || (ext === "webp" ? "image/webp" : "image/jpeg"),
          "Cache-Control": "private, max-age=3600",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  return NextResponse.json({ error: "Not found" }, { status: 404 });
}