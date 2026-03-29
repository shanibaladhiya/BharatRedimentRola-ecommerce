"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import Logo from "@/components/logo";

type AuthUser = {
  email?: string;
  role?: string;
};

type NavItem = {
  href: string;
  label: string;
};

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
        active
          ? "bg-white text-[#285A48] shadow-sm"
          : "text-white/85 hover:bg-white/10 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );
}

export default function Navbar() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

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

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    localStorage.removeItem("cart");
    setUser(null);
    window.location.href = "/";
  }

  const isAdmin = user?.role === "admin";
  const homeHref = !loading && isAdmin ? "/admin" : "/";

  const guestLinks: NavItem[] = [
    { href: "/login", label: "Login" },
    { href: "/register", label: "Register" },
  ];

  const customerLinks: NavItem[] = [
    { href: "/products", label: "Products" },
    { href: "/cart", label: "Cart" },
    { href: "/orders", label: "My Orders" },
    { href: "/profile", label: "Profile" },
  ];

  const adminLinks: NavItem[] = [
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
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#285A48] text-white shadow-md backdrop-blur">
      <nav className="mx-auto flex max-w-7xl flex-col gap-4 px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-4">
          <Link href={homeHref} className="shrink-0">
            <Logo />
          </Link>

          {!loading && isAdmin && (
            <span className="hidden rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-white/85 sm:inline-flex">
              Admin Panel
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-3 lg:items-end">
          {!loading && user?.email && (
            <div className="hidden text-xs font-medium text-white/65 lg:block">
              Signed in as {user.email}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {links.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname === item.href;

              return (
                <NavLink
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  active={active}
                />
              );
            })}

            {!loading && user && (
              <button
                onClick={handleLogout}
                className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-500 hover:border-red-400"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}