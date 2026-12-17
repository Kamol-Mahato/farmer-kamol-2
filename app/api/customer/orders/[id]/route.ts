import { prisma } from "@/lib/prisma";
import { getCustomerId } from "@/lib/customerAuth";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const customerId = await getCustomerId();
  if (!customerId) {
    return NextResponse.json({ error: "লগইন করুন" }, { status: 401 });
  }

  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isFinite(orderId)) {
    return NextResponse.json({ error: "Invalid order" }, { status: 400 });
  }

  try {
    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId },
      include: {
        orderItems: { include: { product: true } },
        courierSummary: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    return NextResponse.json(order);
  } catch (error) {
    console.error("CUSTOMER ORDER DETAIL ERROR:", error);
    return NextResponse.json({ error: "Failed to load order" }, { status: 500 });
  }
}