"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthReady } from "@/hooks/use-auth-ready";

type OrderItem = {
  id: string;
  type: string;
  color_code: string;
  color_name: string;
  cut_size: string;
  meters: number;
  price_per_meter: number;
  total_price: number;
};

type Order = {
  id: string;
  order_number: string;
  total_amount: number;
  status:
    | "Pending"
    | "Confirmed"
    | "In Preparation"
    | "Ready for Pickup"
    | "Completed"
    | "Cancelled";
  pickup_type: string;
  created_at: string;
  order_items: OrderItem[];
};

function formatCurrency(value: number) {
  return `₹${Number(value).toFixed(2)}`;
}

function getStatusClasses(status: Order["status"]) {
  switch (status) {
    case "Pending":
      return "border-yellow-200 bg-yellow-50 text-yellow-700";
    case "Confirmed":
      return "border-blue-200 bg-blue-50 text-blue-700";
    case "In Preparation":
      return "border-purple-200 bg-purple-50 text-purple-700";
    case "Ready for Pickup":
      return "border-green-200 bg-green-50 text-green-700";
    case "Completed":
      return "border-gray-300 bg-gray-100 text-gray-700";
    case "Cancelled":
      return "border-red-200 bg-red-50 text-red-700";
    default:
      return "border-gray-200 bg-gray-50 text-gray-700";
  }
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const { loading: authLoading, userId } = useAuthReady();

  useEffect(() => {
    if (!userId) return;
    fetchOrders(userId);
  }, [userId]);

  async function fetchOrders(currentUserId: string) {
    const supabase = createClient();

    try {
      setLoading(true);
      setMessage("");

      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", currentUserId)
        .maybeSingle();

      if (profileData?.role === "admin") {
        router.replace("/admin");
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `
        )
        .eq("user_id", currentUserId)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage(error.message);
        return;
      }

      setOrders((data as Order[]) || []);
    } catch (error) {
      console.error("Orders fetch error:", error);
      setMessage("Failed to load orders.");
    } finally {
      setLoading(false);
    }
  }

  const readyOrders = useMemo(
    () => orders.filter((order) => order.status === "Ready for Pickup"),
    [orders]
  );

  if (authLoading || loading) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">My Orders</h1>
          <p className="mt-2 text-gray-600">Loading your orders...</p>
        </div>

        <div className="space-y-6">
          {[1, 2].map((item) => (
            <div key={item} className="h-56 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-4xl bg-[#285A48] text-white shadow-xl">
        <div className="grid gap-8 px-8 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
          <div className="space-y-4">
            <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white/85">
              Order Tracking
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Track every order you placed for pickup.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Check order status, review item details, and know when your order is ready
              to collect from the shop.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick overview</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Total orders: {orders.length}</p>
              <p>• Ready for pickup: {readyOrders.length}</p>
              <p>• Pickup type: Shop Pickup</p>
            </div>
          </div>
        </div>
      </section>

      {readyOrders.length > 0 && (
        <section className="rounded-3xl border border-green-200 bg-green-50 p-6 shadow-lg">
          <h2 className="text-xl font-semibold text-green-800">Ready for Pickup</h2>
          <div className="mt-3 space-y-2 text-sm text-green-700">
            {readyOrders.map((order) => (
              <p key={order.id}>
                Your order <span className="font-semibold">{order.order_number}</span> is
                ready for pickup.
              </p>
            ))}
          </div>
        </section>
      )}

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p className="text-sm font-medium text-red-600">{message}</p>
        </div>
      )}

      {!message && orders.length === 0 ? (
        <section className="rounded-3xl bg-white/95 p-10 text-center shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900">No orders yet</h2>
          <p className="mt-3 text-gray-600">
            Your placed orders will appear here once you order products.
          </p>

          <div className="mt-6">
            <button
              onClick={() => router.replace("/products")}
              className="rounded-xl bg-[#408A71] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#285A48]"
            >
              Browse Products
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => (
            <section key={order.id} className="rounded-3xl bg-white/95 p-8 shadow-lg">
              <div className="flex flex-col gap-4 border-b border-[#e4efe9] pb-6 md:flex-row md:items-start md:justify-between">
                <div className="space-y-2">
                  <div className="text-sm font-semibold text-[#285A48]">
                    {new Date(order.created_at).toLocaleString()}
                  </div>
                  <h2 className="text-2xl font-semibold text-gray-900">{order.order_number}</h2>
                  <p className="text-sm text-gray-600">Pickup: {order.pickup_type}</p>
                </div>

                <div
                  className={`w-fit rounded-full border px-4 py-2 text-sm font-medium ${getStatusClasses(
                    order.status
                  )}`}
                >
                  {order.status}
                </div>
              </div>

              <div className="mt-6 grid gap-4">
                {order.order_items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#d7e9e1] bg-[#fcfefd] p-5"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div className="space-y-2">
                        <h3 className="text-lg font-semibold text-gray-900">{item.type}</h3>
                        <p className="text-sm text-gray-600">
                          Color: {item.color_code} - {item.color_name}
                        </p>
                        <p className="text-sm text-gray-600">Cut Size: {item.cut_size} cut</p>
                        <p className="text-sm text-gray-600">Quantity: {item.meters} meters</p>
                      </div>

                      <div className="space-y-2 text-sm text-gray-700 md:text-right">
                        <p>Price per meter: {formatCurrency(item.price_per_meter)}</p>
                        <p className="text-base font-bold text-gray-900">
                          Amount: {formatCurrency(item.total_price)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#e4efe9] pt-6">
                <p className="text-sm text-gray-500">
                  {order.order_items.length} item{order.order_items.length > 1 ? "s" : ""}
                </p>
                <p className="text-xl font-bold text-gray-900">
                  Order Total: {formatCurrency(order.total_amount)}
                </p>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}