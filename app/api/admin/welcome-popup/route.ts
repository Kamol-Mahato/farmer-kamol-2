import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { verifyAdminOnly } from "@/lib/adminAuth";
import { cleanWelcomePopup, parseWelcomePopup } from "@/lib/welcomePopup";

// ✅ স্বাগতম/অফার পপআপের বর্তমান তথ্য পড়া
export async function GET() {
  const admin = await verifyAdminOnly();
  if (!admin) {
    return NextResponse.json({ error: "অনুমতি নেই" }, { status: 401 });
  }
  try {
    const settings = await prisma.systemControlCenter.upsert({
      where: { id: 1 },
      update: {},
      create: { id: 1 },
    });
    return NextResponse.json(parseWelcomePopup(settings.welcomePopup));
  } catch (error) {
    console.error("WELCOME POPUP GET ERROR:", error);
    return NextResponse.json({ error: "লোড করা যায়নি" }, { status: 500 });
  }
}

// ✅ সেভ করা — সেভের সঙ্গে সঙ্গে বাংলা ও ইংরেজি হোম পেজ আপডেট হবে
export async function PUT(request: Request) {
  const admin = await verifyAdminOnly();
  if (!admin) {
    return NextResponse.json({ error: "অনুমতি নেই" }, { status: 401 });
  }
  try {
    const body = await request.json();
    const data = {
      ...cleanWelcomePopup(body),
      updatedAt: new Date().toISOString(),
    };
    await prisma.systemControlCenter.upsert({
      where: { id: 1 },
      update: { welcomePopup: JSON.stringify(data) },
      create: { id: 1, welcomePopup: JSON.stringify(data) },
    });
    revalidatePath("/");
    revalidatePath("/en");
    return NextResponse.json(data);
  } catch (error) {
    console.error("WELCOME POPUP PUT ERROR:", error);
    return NextResponse.json({ error: "সংরক্ষণ করা যায়নি" }, { status: 500 });
  }
}