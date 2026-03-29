"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthReady } from "@/hooks/use-auth-ready";

type CartItem = {
  id: string;
  productTypeId: number;
  type: string;
  colorId: number;
  colorCode: string;
  colorName: string;
  cutId: number;
  cutSize: string;
  meters: number;
  pricePerMeter: number;
  totalPrice: number;
};

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function CartPage() {
  const router = useRouter();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const { loading: authLoading, userId } = useAuthReady();

  useEffect(() => {
  if (!userId) return;

  async function loadCartAndUser() {
    const storedCart = localStorage.getItem("cart");
    const parsedCart: CartItem[] = storedCart ? JSON.parse(storedCart) : [];
    setCartItems(parsedCart);

    const supabase = createClient();

    const { data: profileData } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle();

    if (profileData?.role === "admin") {
      router.replace("/admin");
      return;
    }

    setLoading(false);
  }

  loadCartAndUser();
}, [userId, router]);

  const grandTotal = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  }, [cartItems]);

  function updateCart(updatedCart: CartItem[]) {
    setCartItems(updatedCart);
    localStorage.setItem("cart", JSON.stringify(updatedCart));
  }

  function handleRemoveItem(indexToRemove: number) {
    const updatedCart = cartItems.filter((_, index) => index !== indexToRemove);
    updateCart(updatedCart);
    setMessage("Item removed successfully.");
  }

  function handleClearCart() {
    setCartItems([]);
    localStorage.removeItem("cart");
    localStorage.removeItem("editingCartItem");
    setMessage("Cart cleared successfully.");
  }

  function handleChangeMeters(index: number, value: string) {
    const numericMeters = Number(value);

    if (!value) {
      const updatedCart = [...cartItems];
      updatedCart[index] = {
        ...updatedCart[index],
        meters: 0,
        totalPrice: 0,
      };
      updateCart(updatedCart);
      return;
    }

    if (Number.isNaN(numericMeters) || numericMeters < 0) return;

    const updatedCart = [...cartItems];
    updatedCart[index] = {
      ...updatedCart[index],
      meters: numericMeters,
      totalPrice: numericMeters * updatedCart[index].pricePerMeter,
    };

    updateCart(updatedCart);
    setMessage("");
  }

  function handleEditItem(index: number) {
    localStorage.setItem(
      "editingCartItem",
      JSON.stringify({
        index,
        item: cartItems[index],
      })
    );

    router.replace("/products");
  }

  async function handlePlaceOrder() {
    if (cartItems.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    const hasInvalidItem = cartItems.some((item) => item.meters <= 0);

    if (hasInvalidItem) {
      setMessage("Please enter a valid quantity in meters for all cart items.");
      return;
    }

    const supabase = createClient();

    try {
      setPlacingOrder(true);
      setMessage("");

      if (!userId) {
        setMessage("Please login before placing an order.");
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("full_name, phone_number, whatsapp_number")
        .eq("id", userId)
        .single();

      const orderNumber = `ORD-${Date.now()}`;

      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .insert({
          user_id: userId,
          order_number: orderNumber,
          total_amount: grandTotal,
          status: "Pending",
          pickup_type: "Shop Pickup",
          customer_name: profileData?.full_name ?? "",
          customer_email: "",
          customer_phone: profileData?.phone_number ?? "",
          customer_whatsapp_number: profileData?.whatsapp_number ?? "",
        })
        .select()
        .single();

      if (orderError) {
        setMessage(orderError.message);
        return;
      }

      const itemsToInsert = cartItems.map((item) => ({
        order_id: orderData.id,
        product_variant_id: null,
        type: item.type,
        color_code: item.colorCode,
        color_name: item.colorName,
        cut_size: item.cutSize,
        meters: item.meters,
        price_per_meter: item.pricePerMeter,
        total_price: item.totalPrice,
      }));

      const { error: itemsError } = await supabase
        .from("order_items")
        .insert(itemsToInsert);

      if (itemsError) {
        setMessage(itemsError.message);
        return;
      }

      localStorage.removeItem("cart");
      localStorage.removeItem("editingCartItem");
      setCartItems([]);
      setMessage(`Order placed successfully. Order number: ${orderNumber}`);
    } catch {
      setMessage("Something went wrong while placing the order.");
    } finally {
      setPlacingOrder(false);
    }
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Cart</h1>
          <p className="mt-2 text-gray-600">Loading your cart...</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-4">
            {[1, 2].map((item) => (
              <div key={item} className="h-44 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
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
              Cart Review
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Review your selected lace items before placing the order.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Adjust quantity in meters, edit any item, remove unwanted items, and place
              your order when everything looks correct.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick summary</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Edit any cart item from the products page.</p>
              <p>• Remove any item you no longer need.</p>
              <p>• Orders are placed for shop pickup.</p>
              <p>• Admin can prepare your order before collection.</p>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p
            className={`text-sm font-medium ${
              message.includes("successfully") || message.includes("Order number")
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {message}
          </p>
        </div>
      )}

      {cartItems.length === 0 ? (
        <section className="rounded-3xl bg-white/95 p-10 text-center shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900">Your cart is empty</h2>
          <p className="mt-3 text-gray-600">
            Add products from the catalog to continue with your order.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => router.replace("/products")}
              className="rounded-xl bg-[#408A71] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#285A48]"
            >
              Browse Products
            </button>

            <button
              onClick={() => router.replace("/orders")}
              className="rounded-xl border border-[#cfe3db] px-6 py-3.5 text-sm font-semibold text-[#285A48] transition hover:bg-[#f4faf7]"
            >
              View My Orders
            </button>
          </div>
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            {cartItems.map((item, index) => (
              <section
                key={`${item.id}-${index}`}
                className="rounded-3xl bg-white/95 p-8 shadow-lg"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-4">
                    <div>
                      <div className="text-sm font-semibold text-[#285A48]">
                        {item.colorCode}
                      </div>
                      <h2 className="mt-1 text-2xl font-semibold text-gray-900">
                        {item.type}
                      </h2>
                      <p className="mt-1 text-gray-600">{item.colorName}</p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-2xl border border-[#d7e9e1] p-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Cut Size
                        </div>
                        <div className="mt-2 text-base font-semibold text-gray-900">
                          {item.cutSize} cut
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7e9e1] p-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Price / meter
                        </div>
                        <div className="mt-2 text-base font-semibold text-gray-900">
                          {formatCurrency(item.pricePerMeter)}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7e9e1] p-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Quantity
                        </div>
                        <div className="mt-2 text-base font-semibold text-gray-900">
                          {item.meters} meters
                        </div>
                      </div>

                      <div className="rounded-2xl border border-[#d7e9e1] p-4">
                        <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Amount
                        </div>
                        <div className="mt-2 text-base font-semibold text-gray-900">
                          {formatCurrency(item.totalPrice)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => handleEditItem(index)}
                      className="rounded-xl border border-[#cfe3db] px-4 py-2.5 text-sm font-semibold text-[#285A48] transition hover:bg-[#f4faf7]"
                    >
                      Edit Item
                    </button>

                    <button
                      onClick={() => handleRemoveItem(index)}
                      className="rounded-xl border border-red-300 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>

                <div className="mt-6 border-t border-[#e4efe9] pt-6">
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Quick Quantity Edit (meters)
                  </label>
                  <div className="flex max-w-xs items-center gap-3">
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={item.meters}
                      onChange={(e) => handleChangeMeters(index, e.target.value)}
                      className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
                    />
                  </div>
                </div>
              </section>
            ))}
          </div>

          <aside className="space-y-8">
            <section className="rounded-3xl bg-white/95 p-8 shadow-lg lg:sticky lg:top-28">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-semibold text-gray-900">Order Summary</h2>
                <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                  Cart
                </span>
              </div>

              <div className="space-y-4 text-sm text-gray-700">
                <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                  <span>Total Items</span>
                  <span className="font-medium text-gray-900">{cartItems.length}</span>
                </div>

                <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                  <span>Pickup Type</span>
                  <span className="font-medium text-gray-900">Shop Pickup</span>
                </div>

                <div className="flex justify-between pt-2 text-lg font-bold text-gray-900">
                  <span>Grand Total</span>
                  <span>{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              <div className="mt-8 space-y-3">
                <button
                  onClick={handlePlaceOrder}
                  disabled={placingOrder}
                  className="w-full rounded-xl bg-[#408A71] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#285A48] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {placingOrder ? "Placing Order..." : "Place Order"}
                </button>

                <button
                  onClick={() => router.replace("/products")}
                  className="w-full rounded-xl border border-[#cfe3db] px-5 py-3.5 text-sm font-semibold text-[#285A48] transition hover:bg-[#f4faf7]"
                >
                  Add More Products
                </button>

                <button
                  onClick={handleClearCart}
                  className="w-full rounded-xl border border-red-300 px-5 py-3.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
                >
                  Clear Cart
                </button>
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}