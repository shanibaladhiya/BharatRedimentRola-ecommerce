"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type RegisterFormData = {
  fullName: string;
  phoneNumber: string;
  whatsappNumber: string;
  email: string;
  password: string;
  address: string;
  city: string;
  postalCode: string;
  businessName: string;
  whatsappConsent: boolean;
};

const initialFormData: RegisterFormData = {
  fullName: "",
  phoneNumber: "",
  whatsappNumber: "",
  email: "",
  password: "",
  address: "",
  city: "",
  postalCode: "",
  businessName: "",
  whatsappConsent: false,
};

export default function RegisterPage() {
  const [formData, setFormData] = useState<RegisterFormData>(initialFormData);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function checkUser() {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (active && user) {
        router.replace("/products");
      }
    }

    checkUser();

    return () => {
      active = false;
    };
  }, [router]);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value, type } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" && "checked" in e.target
          ? (e.target as HTMLInputElement).checked
          : value,
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setMessage("");

    if (
      !formData.fullName ||
      !formData.phoneNumber ||
      !formData.whatsappNumber ||
      !formData.email ||
      !formData.password ||
      !formData.address ||
      !formData.city ||
      !formData.postalCode
    ) {
      setMessage("Please fill in all required fields.");
      return;
    }

    if (!formData.whatsappConsent) {
      setMessage("Please allow WhatsApp notifications to continue.");
      return;
    }

    const supabase = createClient();

    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      const userId = data.user?.id;

      if (!userId) {
        setMessage("Signup succeeded, but no user ID was returned.");
        return;
      }

      const { error: profileError } = await supabase.from("profiles").insert({
        id: userId,
        full_name: formData.fullName,
        phone_number: formData.phoneNumber,
        whatsapp_number: formData.whatsappNumber,
        address: formData.address,
        city: formData.city,
        postal_code: formData.postalCode,
        business_name: formData.businessName || null,
        whatsapp_consent: formData.whatsappConsent,
        role: "customer",
      });

      if (profileError) {
        setMessage(profileError.message);
        return;
      }

      await supabase.auth.signOut();

      setFormData(initialFormData);
      router.replace("/login");
    } catch (error) {
      console.error("Register error:", error);
      setMessage("Something went wrong while creating the account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-bold">Create Account</h1>
        <p className="mt-2 text-gray-600">
          New customer? Register here to start ordering textile laces online.
        </p>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-sm text-gray-700">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-black underline">
            Login here
          </Link>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-8 shadow-sm">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Full Name *
            </label>
            <input
              type="text"
              name="fullName"
              value={formData.fullName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Phone Number *
            </label>
            <input
              type="tel"
              name="phoneNumber"
              value={formData.phoneNumber}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              WhatsApp Number *
            </label>
            <input
              type="tel"
              name="whatsappNumber"
              value={formData.whatsappNumber}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Email *
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Password *
            </label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Address *
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleChange}
              rows={4}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              City *
            </label>
            <input
              type="text"
              name="city"
              value={formData.city}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Postal Code *
            </label>
            <input
              type="text"
              name="postalCode"
              value={formData.postalCode}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Business Name
            </label>
            <input
              type="text"
              name="businessName"
              value={formData.businessName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-black"
            />
          </div>
        </div>

        <div className="mt-6">
          <label className="flex items-start gap-3 text-sm text-gray-700">
            <input
              type="checkbox"
              name="whatsappConsent"
              checked={formData.whatsappConsent}
              onChange={handleChange}
              className="mt-1"
            />
            <span>
              I agree to receive order updates and pickup notifications on WhatsApp. *
            </span>
          </label>
        </div>

        <div className="mt-6 flex flex-col gap-4">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>

          {message && (
            <p className="text-sm font-medium text-red-600">{message}</p>
          )}
        </div>
      </form>
    </div>
  );
}