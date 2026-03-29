"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type HomeUser = {
  role?: string;
};

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<HomeUser | null>(null);
  const router = useRouter();

 useEffect(() => {
  const supabase = createClient();
  let mounted = true;

  async function loadUser() {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const authUser = session?.user;

      if (!mounted) return;

      if (!authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser.id)
        .maybeSingle();

      if (!mounted) return;

      setUser({
        role: profileData?.role ?? "customer",
      });
      setLoading(false);
    } catch (error) {
      console.error("loadUser error:", error);
      if (!mounted) return;
      setUser(null);
      setLoading(false);
    }
  }

  loadUser();

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session?.user) {
      if (!mounted) return;
      setUser(null);
      setLoading(false);
      return;
    }

    // defer async work so auth callback finishes first
    setTimeout(async () => {
      try {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .maybeSingle();

        if (!mounted) return;

        setUser({
          role: profileData?.role ?? "customer",
        });
        setLoading(false);
      } catch (error) {
        console.error("auth change error:", error);
        if (!mounted) return;
        setUser({
          role: "customer",
        });
        setLoading(false);
      }
    }, 0);
  });

  return () => {
    mounted = false;
    subscription.unsubscribe();
  };
}, []);

  const isAdmin = user?.role === "admin";

  const primaryAction = useMemo(() => {
    if (loading) return { label: "Loading...", href: "#" };

    if (!user) {
      return { label: "Login to Start Ordering", href: "/login" };
    }

    if (isAdmin) {
      return { label: "Go to Admin Dashboard", href: "/admin" };
    }

    return { label: "Browse Products", href: "/products" };
  }, [loading, user, isAdmin]);

  function handlePrimaryAction() {
    if (primaryAction.href !== "#") {
      router.push(primaryAction.href);
    }
  }

  return (
    <div className="space-y-10">
      <section className="overflow-hidden rounded-4xl bg-[#285A48] text-white shadow-xl">
        <div className="grid gap-10 px-8 py-12 lg:grid-cols-[1.15fr_0.85fr] lg:px-12 lg:py-16">
          <div className="space-y-6">
            <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white/90">
              Advance ordering for textile laces
            </div>

            <div className="space-y-4">
              <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
                Order your lace rolls online and pick them up when ready.
              </h1>

              <p className="max-w-2xl text-lg leading-8 text-white/80">
                Choose product type, color code, cut size, and quantity in meters.
                Place your order in advance and let the shop prepare it before pickup.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 pt-2">
              <button
                onClick={handlePrimaryAction}
                disabled={loading}
                className="rounded-xl bg-[#408A71] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#4b9b80] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {primaryAction.label}
              </button>

              {!loading && !user && (
                <Link
                  href="/register"
                  className="rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  Create Account
                </Link>
              )}

              {!loading && isAdmin && (
                <Link
                  href="/admin/orders"
                  className="rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15"
                >
                  View Orders
                </Link>
              )}
            </div>

            <div className="grid gap-4 pt-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold">3+</div>
                <div className="mt-1 text-sm text-white/75">Main textile categories</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold">7</div>
                <div className="mt-1 text-sm text-white/75">Common cut size options</div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
                <div className="text-2xl font-bold">Pickup</div>
                <div className="mt-1 text-sm text-white/75">Ready when the order is prepared</div>
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <div className="w-full rounded-[1.75rem] border border-white/10 bg-white/10 p-6 shadow-lg backdrop-blur-sm">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-semibold">How it works</h2>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white/80">
                  Simple process
                </span>
              </div>

              <div className="space-y-4">
                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-sm font-semibold text-white/80">Step 1</div>
                  <div className="mt-1 text-base font-semibold">Choose product details</div>
                  <div className="mt-1 text-sm leading-6 text-white/75">
                    Select product type, color, cut size, and meters according to availability.
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-sm font-semibold text-white/80">Step 2</div>
                  <div className="mt-1 text-base font-semibold">Place order in advance</div>
                  <div className="mt-1 text-sm leading-6 text-white/75">
                    Add items to cart and place the order before coming to the shop.
                  </div>
                </div>

                <div className="rounded-2xl bg-white/10 p-4">
                  <div className="text-sm font-semibold text-white/80">Step 3</div>
                  <div className="mt-1 text-base font-semibold">Pick up when ready</div>
                  <div className="mt-1 text-sm leading-6 text-white/75">
                    Track your order status and collect it when the shop marks it ready.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <div className="mb-4 inline-flex rounded-2xl bg-[#EAF4F0] px-3 py-2 text-sm font-semibold text-[#285A48]">
            Product Types
          </div>
          <h2 className="text-2xl font-semibold text-gray-900">Made for textile lace orders</h2>
          <p className="mt-3 text-gray-600">
            Manage Dhupion, Satin Textile, Banglory, and future product types in one catalog flow.
          </p>
        </div>

        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <div className="mb-4 inline-flex rounded-2xl bg-[#EAF4F0] px-3 py-2 text-sm font-semibold text-[#285A48]">
            Flexible Quantity
          </div>
          <h2 className="text-2xl font-semibold text-gray-900">Meter-based ordering</h2>
          <p className="mt-3 text-gray-600">
            Customers can order by meters, choose the correct cut size, and instantly see pricing.
          </p>
        </div>

        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <div className="mb-4 inline-flex rounded-2xl bg-[#EAF4F0] px-3 py-2 text-sm font-semibold text-[#285A48]">
            Pickup Ready
          </div>
          <h2 className="text-2xl font-semibold text-gray-900">Status-based preparation</h2>
          <p className="mt-3 text-gray-600">
            Shop owner can prepare orders in advance and update status until pickup is ready.
          </p>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900">Why this helps your shop</h2>

          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="font-semibold text-[#285A48]">Less waiting at the shop</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                Orders can be prepared before customers arrive, making pickup smoother and faster.
              </p>
            </div>

            <div className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="font-semibold text-[#285A48]">More accurate order details</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                Product type, color, cut size, and meters are selected clearly before submission.
              </p>
            </div>

            <div className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="font-semibold text-[#285A48]">Better order tracking</h3>
              <p className="mt-2 text-sm leading-6 text-gray-600">
                Customers can see their order status, while admin can manage fulfillment in one place.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h2 className="text-2xl font-semibold text-gray-900">Quick access</h2>

          <div className="mt-6 grid gap-4">
            {!loading && !user && (
              <>
                <Link
                  href="/register"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Create customer account</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Register once and start placing advance orders.
                  </div>
                </Link>

                <Link
                  href="/login"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Login to continue</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Existing customers can sign in and continue from products or orders.
                  </div>
                </Link>
              </>
            )}

            {!loading && user && !isAdmin && (
              <>
                <Link
                  href="/products"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Browse products</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Choose available lace options and add them to your cart.
                  </div>
                </Link>

                <Link
                  href="/orders"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Track my orders</div>
                  <div className="mt-1 text-sm text-gray-600">
                    View all placed orders and check their latest status.
                  </div>
                </Link>
              </>
            )}

            {!loading && user && isAdmin && (
              <>
                <Link
                  href="/admin/master-data"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Manage master data</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Add or update product types, colors, and cut sizes.
                  </div>
                </Link>

                <Link
                  href="/admin/availability"
                  className="rounded-2xl border border-[#d7e9e1] p-5 transition hover:border-[#408A71] hover:bg-[#f4faf7]"
                >
                  <div className="text-lg font-semibold text-gray-900">Configure availability</div>
                  <div className="mt-1 text-sm text-gray-600">
                    Set product availability, cut pricing, and final combinations.
                  </div>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}