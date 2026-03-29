"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAdminGuard } from "@/hooks/useAdminGuard";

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

type OrderStatus =
  | "Pending"
  | "Confirmed"
  | "In Preparation"
  | "Ready for Pickup"
  | "Completed"
  | "Cancelled";

type Order = {
  id: string;
  user_id: string;
  order_number: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  customer_whatsapp_number: string | null;
  total_amount: number;
  status: OrderStatus;
  pickup_type: string;
  created_at: string;
  order_items: OrderItem[];
};

type ProfileContact = {
  phone_number: string | null;
  whatsapp_number: string | null;
};

const statuses: OrderStatus[] = [
  "Pending",
  "Confirmed",
  "In Preparation",
  "Ready for Pickup",
  "Completed",
  "Cancelled",
];

function formatCurrency(value: number) {
  return `₹${Number(value).toFixed(2)}`;
}

function getStatusClasses(status: OrderStatus) {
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

function normalizeWhatsAppNumber(phone: string) {
  return phone.replace(/[^\d]/g, "");
}

function buildWhatsAppMessage(order: Order) {
  const customerName = order.customer_name || "Customer";

  return [
    `Hello ${customerName},`,
    ``,
    `Your order ${order.order_number} is ready for pickup.`,
    `Pickup type: ${order.pickup_type}`,
    `Order total: ${formatCurrency(order.total_amount)}`,
    ``,
    `Please visit the shop to collect your order.`,
    `Thank you.`,
  ].join("\n");
}

export default function AdminOrdersPage() {
  const { loading: guardLoading, isAdmin } = useAdminGuard();
  const [orders, setOrders] = useState<Order[]>([]);
  const [profileContacts, setProfileContacts] = useState<Record<string, ProfileContact>>({});
  const [message, setMessage] = useState("");
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      fetchOrders();
    }
  }, [isAdmin]);

  async function fetchOrders() {
    const supabase = createClient();

    try {
      setLoadingOrders(true);
      setMessage("");

      const { data, error } = await supabase
        .from("orders")
        .select(
          `
          *,
          order_items (*)
        `
        )
        .order("created_at", { ascending: false });

      if (error) {
        setMessage(error.message);
        return;
      }

      const fetchedOrders = (data as Order[]) || [];
      setOrders(fetchedOrders);
      await fetchLatestProfileContacts(fetchedOrders);
    } catch (error) {
      console.error("Admin orders fetch error:", error);
      setMessage("Failed to load orders.");
    } finally {
      setLoadingOrders(false);
    }
  }

  async function fetchLatestProfileContacts(fetchedOrders: Order[]) {
    const supabase = createClient();

    try {
      const uniqueUserIds = Array.from(
        new Set(fetchedOrders.map((order) => order.user_id).filter(Boolean))
      );

      if (uniqueUserIds.length === 0) {
        setProfileContacts({});
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, phone_number, whatsapp_number")
        .in("id", uniqueUserIds);

      if (error) {
        console.error("Profile contacts fetch error:", error);
        return;
      }

      const mappedContacts: Record<string, ProfileContact> = {};

      (data || []).forEach((profile: any) => {
        mappedContacts[profile.id] = {
          phone_number: profile.phone_number ?? null,
          whatsapp_number: profile.whatsapp_number ?? null,
        };
      });

      setProfileContacts(mappedContacts);
    } catch (error) {
      console.error("Profile contacts fetch error:", error);
    }
  }

  async function updateStatus(orderId: string, status: OrderStatus) {
    const supabase = createClient();
    const previousOrders = orders;

    setUpdatingOrderId(orderId);
    setMessage("");

    setOrders((currentOrders) =>
      currentOrders.map((order) =>
        order.id === orderId ? { ...order, status } : order
      )
    );

    try {
      const { error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", orderId);

      if (error) {
        setOrders(previousOrders);
        setMessage(error.message);
        return;
      }

      setMessage(`Order status updated to ${status}.`);
    } catch (error) {
      console.error("Status update error:", error);
      setOrders(previousOrders);
      setMessage("Failed to update order status.");
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function handleSendWhatsApp(order: Order) {
    const latestProfile = profileContacts[order.user_id];
    const latestWhatsApp = latestProfile?.whatsapp_number || "";

    if (!latestWhatsApp.trim()) {
      setMessage("Customer does not have a current WhatsApp number in profile.");
      return;
    }

    const phone = normalizeWhatsAppNumber(latestWhatsApp);

    if (!phone) {
      setMessage("The current profile WhatsApp number is invalid.");
      return;
    }

    const text = encodeURIComponent(buildWhatsAppMessage(order));
    const whatsappUrl = `https://wa.me/${phone}?text=${text}`;

    window.open(whatsappUrl, "_blank");
  }

  const pendingActiveOrdersCount = useMemo(() => {
    return orders.filter(
      (order) =>
        order.status === "Pending" ||
        order.status === "Confirmed" ||
        order.status === "In Preparation"
    ).length;
  }, [orders]);

  const readyForPickupCount = useMemo(() => {
    return orders.filter((order) => order.status === "Ready for Pickup").length;
  }, [orders]);

  if (guardLoading || loadingOrders) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Admin Orders</h1>
          <p className="mt-2 text-gray-600">Loading all customer orders...</p>
        </div>

        <div className="space-y-6">
          {[1, 2].map((item) => (
            <div key={item} className="h-64 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-4xl bg-[#285A48] text-white shadow-xl">
        <div className="grid gap-8 px-8 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-10">
          <div className="space-y-4">
            <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white/85">
              Admin Order Management
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              View and manage all customer orders in one place.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Review order details, check customer information, update order status,
              and send pickup messages using the customer&apos;s current profile WhatsApp number.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick overview</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Total orders: {orders.length}</p>
              <p>• Pending / Active orders: {pendingActiveOrdersCount}</p>
              <p>• Ready for pickup: {readyForPickupCount}</p>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p
            className={`text-sm font-medium ${
              message.includes("updated") ? "text-green-600" : "text-red-600"
            }`}
          >
            {message}
          </p>
        </div>
      )}

      {orders.length === 0 ? (
        <section className="rounded-3xl bg-white/95 p-10 text-center shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900">No orders found</h2>
          <p className="mt-3 text-gray-600">
            Customer orders will appear here once users start placing them.
          </p>
        </section>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const latestProfile = profileContacts[order.user_id];
            const isUpdatingThisOrder = updatingOrderId === order.id;

            return (
              <section key={order.id} className="rounded-3xl bg-white/95 p-8 shadow-lg">
                <div className="flex flex-col gap-6 border-b border-[#e4efe9] pb-6 xl:flex-row xl:items-start xl:justify-between">
                  <div className="space-y-2">
                    <div className="text-sm font-semibold text-[#285A48]">
                      {new Date(order.created_at).toLocaleString()}
                    </div>
                    <h2 className="text-2xl font-semibold text-gray-900">
                      {order.order_number}
                    </h2>
                    <p className="text-sm text-gray-600">Pickup: {order.pickup_type}</p>
                  </div>

                  <div className="w-full max-w-sm space-y-3">
                    <div
                      className={`inline-flex rounded-full border px-4 py-2 text-sm font-medium ${getStatusClasses(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </div>

                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value as OrderStatus)
                      }
                      disabled={isUpdatingThisOrder}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none disabled:opacity-70"
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>

                    {isUpdatingThisOrder && (
                      <p className="text-xs font-medium text-[#285A48]">
                        Updating order...
                      </p>
                    )}

                    {order.status === "Ready for Pickup" && (
                      <button
                        onClick={() => handleSendWhatsApp(order)}
                        className="w-full rounded-xl bg-[#408A71] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#285A48]"
                      >
                        Send WhatsApp Pickup Message
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-6 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                  <div className="rounded-2xl border border-[#d7e9e1] p-5">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Order Contact Snapshot
                    </h3>

                    <div className="mt-4 grid gap-3 text-sm text-gray-700">
                      <p>
                        <span className="font-semibold">Name:</span>{" "}
                        {order.customer_name || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Email:</span>{" "}
                        {order.customer_email || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Phone:</span>{" "}
                        {order.customer_phone || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">WhatsApp:</span>{" "}
                        {order.customer_whatsapp_number || "-"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[#d7e9e1] p-5">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Current Profile Contact
                    </h3>

                    <div className="mt-4 grid gap-3 text-sm text-gray-700">
                      <p>
                        <span className="font-semibold">Latest Phone:</span>{" "}
                        {latestProfile?.phone_number || "-"}
                      </p>
                      <p>
                        <span className="font-semibold">Latest WhatsApp:</span>{" "}
                        {latestProfile?.whatsapp_number || "-"}
                      </p>
                      <p className="rounded-xl bg-[#f4faf7] px-3 py-2 text-xs text-[#285A48]">
                        WhatsApp notifications use the current profile WhatsApp number only.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-[#d7e9e1] p-5">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Order Summary
                  </h3>

                  <div className="mt-4 space-y-3 text-sm text-gray-700">
                    <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                      <span>Total Items</span>
                      <span className="font-medium text-gray-900">
                        {order.order_items.length}
                      </span>
                    </div>

                    <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                      <span>Pickup Type</span>
                      <span className="font-medium text-gray-900">
                        {order.pickup_type}
                      </span>
                    </div>

                    <div className="flex justify-between pt-2 text-base font-bold text-gray-900">
                      <span>Order Total</span>
                      <span>{formatCurrency(order.total_amount)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900">Ordered Items</h3>

                  <div className="mt-4 space-y-4">
                    {order.order_items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-[#d7e9e1] bg-[#fcfefd] p-5"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                          <div className="space-y-2">
                            <h4 className="text-lg font-semibold text-gray-900">
                              {item.type}
                            </h4>
                            <p className="text-sm text-gray-600">
                              Color: {item.color_code} - {item.color_name}
                            </p>
                            <p className="text-sm text-gray-600">
                              Cut Size: {item.cut_size} cut
                            </p>
                            <p className="text-sm text-gray-600">
                              Quantity: {item.meters} meters
                            </p>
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
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}