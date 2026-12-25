"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShoppingBag, Truck, UserCog, Sprout, Package } from "lucide-react";
import { generateCustomId } from "@/lib/orderIdUtils";

interface OrderItem {
  id: number;
  quantity: number;
  sizeLabel?: string | null;
  product: { name: string; nameEn?: string | null; unit: string };
}

interface Order {
  id: number;
  createdAt: string;
  finalCodAmount: number;
  orderStatus: string;
  dailySeq: number;
  courierSummary: { courierStatus: string } | null;
  orderItems: OrderItem[];
}

const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  DELIVERY_ONGOING: "Out for Delivery",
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
  PENDING: "bg-yellow-500 text-white border-yellow-600",
  CONFIRMED: "bg-blue-600 text-white border-blue-700",
  DELIVERY_ONGOING: "bg-indigo-600 text-white border-indigo-700",
  DELIVERED: "bg-green-600 text-white border-green-700",
  PAID_RETURN: "bg-orange-500 text-white border-orange-600",
  PARTIAL_DELIVERY: "bg-orange-500 text-white border-orange-600",
  RETURNED: "bg-red-600 text-white border-red-700",
  CANCELLED: "bg-red-600 text-white border-red-700",
  REFUNDED: "bg-gray-600 text-white border-gray-700",
  LOST: "bg-red-600 text-white border-red-700",
  DAMAGED: "bg-red-600 text-white border-red-700",
};

const productName = (item: OrderItem) => (item.product.nameEn || item.product.name) + (item.sizeLabel ? ` (${item.sizeLabel})` : "");

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${
        STATUS_COLOR[status] || "bg-gray-50 text-gray-700 border-gray-200"
      }`}
    >
      {STATUS_LABEL[status] || status}
    </span>
  );
}

// কুরিয়ারের নাম শুধু ডেলিভারি চলাকালীন দেখাবে
function CourierTag({ order }: { order: Order }) {
  if (order.orderStatus !== "DELIVERY_ONGOING" || !order.courierSummary) {
    return null;
  }
  return (
    <span className="mt-1.5 flex items-center gap-1 text-xs font-bold text-orange-700">
      <Truck size={13} /> {order.courierSummary.courierStatus}
    </span>
  );
}

export default function CustomerDashboardEn() {
  const router = useRouter();
  const [customer, setCustomer] = useState<{ name: string; id: number } | null>(
    null,
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvestor, setShowInvestor] = useState(false);

  useEffect(() => {
    fetch("/api/settings/investment-flag")
      .then((res) => res.json())
      .then((data) => setShowInvestor(Boolean(data.enabled)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      router.replace("/en/login");
      return;
    }
    setCustomer(JSON.parse(storedUser));

    async function fetchCustomerOrders() {
      try {
        const res = await fetch(`/api/customer/orders`);
        if (!res.ok) {
          router.replace("/en/login");
          return;
        }
        setOrders(await res.json());
      } catch (error) {
        console.error("Order load failed", error);
      } finally {
        setLoading(false);
      }
    }

    fetchCustomerOrders();
  }, [router]);

  if (loading)
    return (
      <div className="min-h-[60vh] text-center py-20 text-gray-600 font-medium">
        Loading your dashboard...
      </div>
    );

  const actions = [
    { href: "/en/shop", label: "Order Now", Icon: ShoppingBag, primary: true },
    { href: "/en/customer/settings", label: "My Info", Icon: UserCog },
    ...(showInvestor
      ? [{ href: "/en/customer/investor", label: "Invest", Icon: Sprout }]
      : []),
  ];

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* প্রোফাইল কার্ড */}
      <div className="rounded-2xl bg-green-800 p-4 sm:p-6 text-white">
        <h1 className="text-lg sm:text-2xl font-bold break-words">
          Welcome, {customer?.name}!
        </h1>
        <p className="mt-1 text-sm text-green-100">
          Check the status of your orders here.
        </p>
      </div>

      {/* অ্যাকশন বাটন */}
      <nav
        className={`mt-3 grid gap-2 sm:gap-3 ${
          actions.length === 4 ? "grid-cols-4" : "grid-cols-3"
        }`}
      >
        {actions.map(({ href, label, Icon, primary }) => (
          <Link
            key={href}
            href={href}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 rounded-xl border px-1 py-3 text-center text-xs sm:text-sm font-bold leading-tight transition ${
              primary
                ? "bg-green-700 border-green-700 text-white hover:bg-green-600"
                : "bg-white border-green-200 text-green-800 hover:bg-green-50"
            }`}
          >
            <Icon size={20} className="shrink-0" />
            <span>{label}</span>
          </Link>
        ))}
      </nav>

      <h2 className="mt-5 mb-3 text-base sm:text-xl font-bold text-gray-900">
        My Orders ({orders.length})
      </h2>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white px-4 py-8 text-center">
          <Package size={32} className="mx-auto text-green-700" />
          <p className="mt-2 font-medium text-gray-700">You haven't placed any orders yet.</p>
          <Link
            href="/en/shop"
            className="mt-4 inline-block rounded-xl bg-green-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-green-600"
          >
            Order Now
          </Link>
        </div>
      ) : (
        <>
          {/* মোবাইল: অর্ডার কার্ড */}
          <ul className="space-y-3 md:hidden">
            {orders.map((order) => (
              <li key={order.id}>
              <Link
                href={`/customer/orders/${order.id}`}
                className="block rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm active:scale-[0.99] transition hover:border-green-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 break-all">
                      {generateCustomId(order.createdAt, order.dailySeq)}
                    </p>
                    <p className="text-xs text-gray-600">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={order.orderStatus} />
                </div>
                <div className="my-2.5 border-y border-gray-100 py-2 text-sm font-medium text-gray-800">
                  {order.orderItems.map((item) => (
                    <p key={item.id}>
                      {productName(item)} × {item.quantity}
                    </p>
                  ))}
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Bill</span>
                  <span className="text-base font-bold text-green-700">
                    ৳ {order.finalCodAmount}
                  </span>
                </div>
                <CourierTag order={order} />
                </Link>
              </li>
            ))}
          </ul>

          {/* পিসি: টেবিল */}
          <div className="hidden md:block overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-700 border-b">
                <tr>
                  <th className="px-4 py-3">Order ID</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Total Bill</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {orders.map((order) => (
                  <tr
                  key={order.id}
                  className="hover:bg-green-50 cursor-pointer"
                  onClick={() => router.push(`/customer/orders/${order.id}`)}
                >
                    <td className="px-4 py-3 font-bold text-gray-900">
                      {generateCustomId(order.createdAt, order.dailySeq)}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {order.orderItems.map((item) => (
                        <div key={item.id}>
                          {productName(item)} × {item.quantity}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 font-bold text-green-700 whitespace-nowrap">
                      ৳ {order.finalCodAmount}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={order.orderStatus} />
                      <CourierTag order={order} />
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {formatDate(order.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}