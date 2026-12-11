import { NextResponse } from "next/server";
import { isOrdersEnabledCached } from "@/lib/orderGate";

// পাবলিক রুট, সবসময় তাজা তথ্য দেয় (ক্যাশ হয় না)
export const dynamic = "force-dynamic";

export async function GET() {
  const enabled = await isOrdersEnabledCached();
  return NextResponse.json(
    { enabled },
    { headers: { "Cache-Control": "no-store" } },
  );
}