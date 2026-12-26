"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Package, Truck, MapPin, Calendar } from "lucide-react";
import { generateCustomId } from "@/lib/orderIdUtils";

interface OrderItem {
  id: number;
  quantity: number;
  sizeLabel?: string | null;
  product: { name: string; unit: string };
}

interface Order {
  id: number;
  createdAt: string;
  finalCodAmount: number;
  discountAmount?: number;
  orderStatus: string;
  dailySeq: number;
  address?: string | null;
  customerNote?: string | null;
  paymentMethod?: string | null;
  gatewayName?: string | null;
  trxId?: string | null;
  courierSummary: { courierStatus: string; courierProvider?: string | null } | null;
  orderItems: OrderItem[];
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  DELIVERY_ONGOING: "Delivery Ongoing",
  DELIVERED: "Delivered",
  PAID_RETURN: "Paid Return",
  PARTIAL_DELIVERY: "Partial Delivery",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
  LOST: "Lost",
  DAMAGED: "Damaged",
};

const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-yellow-500 text-white",
  CONFIRMED: "bg-blue-600 text-white",
  DELIVERY_ONGOING: "bg-indigo-600 text-white",
  DELIVERED: "bg-green-600 text-white",
  PAID_RETURN: "bg-orange-500 text-white",
  PARTIAL_DELIVERY: "bg-orange-500 text-white",
  RETURNED: "bg-red-600 text-white",
  CANCELLED: "bg-red-600 text-white",
  REFUNDED: "bg-gray-600 text-white",
  LOST: "bg-red-600 text-white",
  DAMAGED: "bg-red-600 text-white",
};

export default function CustomerOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/customer/orders/${id}`);
        if (res.status === 401) {
          router.replace("/en/login");
          return;
        }
        if (!res.ok) {
          setError("Order not found");
          return;
        }
        setOrder(await res.json());
      } catch {
        setError("Failed to load");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, router]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center text-gray-600 font-medium">
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-lg mx-auto px-4 py-10 text-center">
        <p className="text-red-600 font-bold mb-4">{error || "Order not found"}</p>
        <Link href="/en/customer/dashboard" className="text-green-700 font-bold underline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const customId = generateCustomId(order.createdAt, order.dailySeq);
  const dateStr = new Date(order.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="max-w-lg mx-auto px-3 py-4 pb-24">
      <div className="flex items-center gap-3 mb-4">
        <Link
          href="/en/customer/dashboard"
          className="w-9 h-9 rounded-full bg-green-50 text-green-800 flex items-center justify-center border border-green-100"
        >
          <ArrowLeft size={18} />
        </Link>
        <div>
          <p className="text-xs text-gray-500">Order Details</p>
          <h1 className="text-base font-bold text-gray-900">{customId}</h1>
        </div>
      </div>

      <div className="rounded-2xl bg-green-800 text-white p-4 mb-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-green-100">Status</span>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
              STATUS_COLOR[order.orderStatus] || "bg-gray-600 text-white"
            }`}
          >
            {STATUS_LABEL[order.orderStatus] || order.orderStatus}
          </span>
        </div>
        {order.orderStatus === "DELIVERY_ONGOING" && order.courierSummary && (
          <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-green-50">
            <Truck size={15} /> {order.courierSummary.courierStatus}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 mb-3 space-y-3">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar size={15} className="text-green-700" />
          <span>{dateStr}</span>
        </div>

        <div>
          <p className="text-xs font-bold text-gray-500 mb-2 flex items-center gap-1">
            <Package size={14} /> Products
          </p>
          <ul className="space-y-1.5">
            {order.orderItems.map((item) => (
              <li
                key={item.id}
                className="flex justify-between text-sm font-medium text-gray-800 border-b border-gray-50 pb-1.5 last:border-0"
              >
                <span>
                  {item.product.name}{item.sizeLabel ? ` (${item.sizeLabel})` : ""} × {item.quantity}
                </span>
                <span className="text-gray-500 text-xs">{item.product.unit}</span>
              </li>
            ))}
          </ul>
        </div>

        {!!order.discountAmount && (
          <div className="flex justify-between items-center text-sm text-green-700">
            <span>Coupon discount</span>
            <span>- ৳ {order.discountAmount}</span>
          </div>
        )}
        <div className="flex justify-between items-center pt-1 border-t border-gray-100">
          <span className="text-sm text-gray-600">Total Bill</span>
          <span className="text-lg font-bold text-green-700">৳ {order.finalCodAmount}</span>
        </div>
      </div>

      {(order.address || order.customerNote) && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 mb-3 space-y-2">
          {order.address && (
            <div>
              <p className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-1">
                <MapPin size={14} /> Delivery Address
              </p>
              <p className="text-sm text-gray-800">{order.address}</p>
            </div>
          )}
          {order.customerNote && (
            <div>
              <p className="text-xs font-bold text-gray-500 mb-1">Note</p>
              <p className="text-sm text-gray-700">{order.customerNote}</p>
            </div>
          )}
        </div>
      )}

      {(order.paymentMethod || order.trxId) && (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 mb-3 text-sm">
          <p className="text-xs font-bold text-gray-500 mb-1">Payment</p>
          <p className="font-medium text-gray-800">
            {order.paymentMethod === "GATEWAY"
              ? `Online (${order.gatewayName || "—"})`
              : "Cash on Delivery"}
          </p>
          {order.trxId && (
            <p className="text-xs text-gray-500 mt-1">TrxID: {order.trxId}</p>
          )}
        </div>
      )}

      <Link
        href="/en/customer/dashboard"
        className="block text-center rounded-xl bg-green-700 text-white py-3 font-bold text-sm hover:bg-green-600 transition"
      >
        View all orders
      </Link>
    </div>
  );
}
