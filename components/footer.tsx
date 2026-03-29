"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/logo";

type FooterUser = {
  email?: string;
  role?: string;
};

type FooterLink = {
  href: string;
  label: string;
};

export default function Footer() {
  const [user, setUser] = useState<FooterUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    async function validateUser() {
      const {
        data: { user: authUser },
        error,
      } = await supabase.auth.getUser();

      if (error || !authUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser.id)
        .maybeSingle();

      setUser({
        email: authUser.email,
        role: profileData?.role ?? "customer",
      });

      setLoading(false);
    }

    validateUser();

    const {
  data: { subscription },
} = supabase.auth.onAuthStateChange((_event, session) => {
  if (!session?.user) {
    setUser(null);
    setLoading(false);
    return;
  }

  // Defer async work until after the auth callback finishes
  setTimeout(async () => {
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .maybeSingle();

      setUser({
        email: session.user.email,
        role: profileData?.role ?? "customer",
      });
    } catch (error) {
      console.error("Navbar auth change error:", error);
      setUser({
        email: session.user.email,
        role: "customer",
      });
    } finally {
      setLoading(false);
    }
  }, 0);
});

    
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const isAdmin = user?.role === "admin";

  const guestLinks: FooterLink[] = [
    { href: "/login", label: "Login" },
    { href: "/register", label: "Register" },
  ];

  const customerLinks: FooterLink[] = [
    { href: "/products", label: "Products" },
    { href: "/cart", label: "Cart" },
    { href: "/orders", label: "My Orders" },
    { href: "/profile", label: "Profile" },
  ];

  const adminLinks: FooterLink[] = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/master-data", label: "Product Data" },
    { href: "/admin/availability", label: "Product Availability" },
    { href: "/profile", label: "Profile" },
  ];

  const links = !loading
    ? !user
      ? guestLinks
      : isAdmin
      ? adminLinks
      : customerLinks
    : [];

  return (
    <footer className="mt-16 border-t border-white/10 bg-[#285A48] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-md text-sm leading-6 text-white/72">
            Premium textile laces with advance ordering, clear product selection,
            and smooth pickup management.
          </p>

          {!loading && user?.email && (
            <div className="text-xs font-medium text-white/55">
              Signed in as {user.email}
            </div>
          )}
        </div>

        <div className="grid gap-8 sm:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white/70">
              Navigation
            </h3>
            <div className="mt-4 flex flex-col gap-3 text-sm">
              {links.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="w-fit text-white/82 transition hover:text-white"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white/70">
              Platform
            </h3>
            <div className="mt-4 space-y-3 text-sm text-white/72">
              <p>Advance ordering</p>
              <p>Meter-based quantity</p>
              <p>Pickup-ready workflow</p>
              <p>{isAdmin ? "Admin operations" : "Customer ordering"}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-4 text-sm text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Bharat Rediment Roll. All rights reserved.</p>
          <p>{isAdmin ? "Admin navigation enabled" : "Customer portal enabled"}</p>
        </div>
      </div>
    </footer>
  );
}