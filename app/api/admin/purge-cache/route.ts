import { NextResponse } from "next/server";
import { verifyAdminOnly } from "@/lib/adminAuth";
import { purgeCloudflareCache } from "@/lib/cloudflare";

export async function POST() {
  const admin = await verifyAdminOnly();
  if (!admin) {
    return NextResponse.json({ error: "অনুমতি নেই" }, { status: 401 });
  }
  const ok = await purgeCloudflareCache();
  return NextResponse.json({ ok }, { status: ok ? 200 : 500 });
}