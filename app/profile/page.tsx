"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getUserWithRetry } from "@/lib/auth/get-user-with-retry";

type Profile = {
  full_name: string;
  phone_number: string;
  whatsapp_number: string;
  address: string;
  city: string;
  postal_code: string;
  business_name: string | null;
  whatsapp_consent: boolean;
  email?: string;
  role?: string;
};

type EditableProfile = {
  full_name: string;
  phone_number: string;
  whatsapp_number: string;
  address: string;
  city: string;
  postal_code: string;
  business_name: string;
  whatsapp_consent: boolean;
};

export default function ProfilePage() {
  const router = useRouter();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [formData, setFormData] = useState<EditableProfile | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  async function fetchProfile() {
    const supabase = createClient();

    try {
      setLoading(true);
      setMessage("");

      const user = await getUserWithRetry();

  if (!user) {
    router.push("/login");
    return;
  }

      const { data: profileData, error } = await supabase
        .from("profiles")
        .select(
          "full_name, phone_number, whatsapp_number, address, city, postal_code, business_name, whatsapp_consent, role"
        )
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!profileData) {
        setMessage("Profile not found for this user.");
        return;
      }

      const fullProfile: Profile = {
        full_name: profileData.full_name,
        phone_number: profileData.phone_number,
        whatsapp_number: profileData.whatsapp_number,
        address: profileData.address,
        city: profileData.city,
        postal_code: profileData.postal_code,
        business_name: profileData.business_name,
        whatsapp_consent: profileData.whatsapp_consent,
        role: profileData.role,
        email: user.email ?? "",
      };

      setProfile(fullProfile);
      setFormData({
        full_name: profileData.full_name,
        phone_number: profileData.phone_number,
        whatsapp_number: profileData.whatsapp_number,
        address: profileData.address,
        city: profileData.city,
        postal_code: profileData.postal_code,
        business_name: profileData.business_name ?? "",
        whatsapp_consent: profileData.whatsapp_consent,
      });
    } catch (error) {
      console.error("Profile fetch error:", error);
      setMessage("Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    if (!formData) return;

    const { name, value, type } = e.target;

    setFormData({
      ...formData,
      [name]:
        type === "checkbox" && "checked" in e.target
          ? (e.target as HTMLInputElement).checked
          : value,
    });
  }

  async function handleSaveProfile() {
    if (!formData) return;

    const supabase = createClient();

    try {
      setSaving(true);
      setMessage("");

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: formData.full_name,
          phone_number: formData.phone_number,
          whatsapp_number: formData.whatsapp_number,
          address: formData.address,
          city: formData.city,
          postal_code: formData.postal_code,
          business_name: formData.business_name || null,
          whatsapp_consent: formData.whatsapp_consent,
        })
        .eq("id", user.id);

      if (error) {
        setMessage(error.message);
        return;
      }

      setMessage("Profile updated successfully.");
      setIsEditing(false);
      await fetchProfile();
    } catch (error) {
      console.error("Profile update error:", error);
      setMessage("Failed to update profile.");
    } finally {
      setSaving(false);
    }
  }

  function handleCancelEdit() {
    if (!profile) return;

    setFormData({
      full_name: profile.full_name,
      phone_number: profile.phone_number,
      whatsapp_number: profile.whatsapp_number,
      address: profile.address,
      city: profile.city,
      postal_code: profile.postal_code,
      business_name: profile.business_name ?? "",
      whatsapp_consent: profile.whatsapp_consent,
    });

    setIsEditing(false);
    setMessage("");
  }

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    localStorage.removeItem("cart");
    window.location.href = "/";
  }

  const isAdmin = profile?.role === "admin";

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="mt-2 text-gray-600">Loading your profile...</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <div className="h-96 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
          <div className="h-96 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
        </div>
      </div>
    );
  }

  if (!profile || !formData) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">My Profile</h1>
          <p className="mt-2 text-gray-600">
            {message || "No profile information found."}
          </p>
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
              {isAdmin ? "Admin Profile" : "Customer Profile"}
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              {isAdmin
                ? "Manage your admin account and communication details."
                : "Manage your profile and contact information."}
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              {isAdmin
                ? "Keep your admin account details updated so order handling and shop operations stay organized."
                : "Keep your contact details updated so order communication and pickup coordination stay smooth."}
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick actions</h2>
            <div className="mt-4 space-y-3">
              <button
                onClick={() => {
                  setIsEditing(true);
                  setMessage("");
                }}
                className="w-full rounded-xl border border-[#7fd0b3] bg-[#408A71] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#4b9b80]"
              >
                Edit Profile
              </button>

              <button
                onClick={handleLogout}
                className="w-full rounded-xl border border-red-300 bg-red-500/90 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p
            className={`text-sm font-medium ${
              message.includes("successfully")
                ? "text-green-600"
                : "text-red-600"
            }`}
          >
            {message}
          </p>
        </div>
      )}

      {!isEditing ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr]">
          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-900">
              {isAdmin ? "Admin Information" : "Personal Information"}
            </h2>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <InfoCard label="Full Name" value={profile.full_name} />
              <InfoCard label="Email" value={profile.email || "-"} />
              <InfoCard label="Phone Number" value={profile.phone_number} />
              <InfoCard
                label="WhatsApp Number"
                value={profile.whatsapp_number}
              />
              <InfoCard label="City" value={profile.city} />
              <InfoCard label="Postal Code" value={profile.postal_code} />
            </div>

            <div className="mt-4 grid gap-4">
              <InfoCard
                label="Address"
                value={profile.address}
                fullWidth
              />
              <InfoCard
                label={isAdmin ? "Shop / Business Name" : "Business Name"}
                value={profile.business_name || "-"}
                fullWidth
              />
            </div>
          </section>

          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <h2 className="text-2xl font-semibold text-gray-900">
              {isAdmin ? "Admin Preferences" : "Communication Preferences"}
            </h2>

            <div className="mt-6 space-y-4">
              <div className="rounded-2xl border border-[#d7e9e1] p-5">
                <div className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  WhatsApp Consent
                </div>
                <div className="mt-2 text-lg font-semibold text-gray-900">
                  {profile.whatsapp_consent ? "Allowed" : "Not Allowed"}
                </div>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  {profile.whatsapp_consent
                    ? isAdmin
                      ? "Admin updates and communication preferences are enabled for WhatsApp."
                      : "You can receive order updates and pickup notifications on WhatsApp."
                    : isAdmin
                    ? "WhatsApp communication is currently disabled for this admin account."
                    : "You are currently not opted in for WhatsApp order updates."}
                </p>
              </div>

              <div className="rounded-2xl border border-[#d7e9e1] p-5">
                <div className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                  {isAdmin ? "Operational Note" : "Pickup Communication"}
                </div>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  {isAdmin
                    ? "Keep your admin contact information current so shop operations and customer coordination stay smooth."
                    : "Keep your phone number and WhatsApp number correct so the shop can contact you if needed."}
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-900">
              Edit Profile
            </h2>
            <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
              Update details
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <FormField label="Full Name">
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
              />
            </FormField>

            <FormField label="Email">
              <input
                type="text"
                value={profile.email}
                readOnly
                className="w-full rounded-xl border border-gray-300 bg-gray-100 px-4 py-3 text-gray-700 outline-none"
              />
            </FormField>

            <FormField label="Phone Number">
              <input
                type="text"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
              />
            </FormField>

            <FormField label="WhatsApp Number">
              <input
                type="text"
                name="whatsapp_number"
                value={formData.whatsapp_number}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
              />
            </FormField>

            <FormField label="City">
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
              />
            </FormField>

            <FormField label="Postal Code">
              <input
                type="text"
                name="postal_code"
                value={formData.postal_code}
                onChange={handleChange}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
              />
            </FormField>

            <div className="md:col-span-2">
              <FormField label="Address">
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  rows={4}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
                />
              </FormField>
            </div>

            <div className="md:col-span-2">
              <FormField label={isAdmin ? "Shop / Business Name" : "Business Name"}>
                <input
                  type="text"
                  name="business_name"
                  value={formData.business_name}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
                />
              </FormField>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-[#d7e9e1] p-5">
            <label className="flex items-start gap-3 text-sm text-gray-700">
              <input
                type="checkbox"
                name="whatsapp_consent"
                checked={formData.whatsapp_consent}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                {isAdmin
                  ? "I agree to receive admin communication and updates on WhatsApp."
                  : "I agree to receive order updates and pickup notifications on WhatsApp."}
              </span>
            </label>
          </div>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              onClick={handleSaveProfile}
              disabled={saving}
              className="rounded-xl bg-[#408A71] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#285A48] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>

            <button
              onClick={handleCancelEdit}
              className="rounded-xl border border-[#cfe3db] px-6 py-3.5 text-sm font-semibold text-[#285A48] transition hover:bg-[#f4faf7]"
            >
              Cancel
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function InfoCard({
  label,
  value,
  fullWidth = false,
}: {
  label: string;
  value: string;
  fullWidth?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-[#d7e9e1] p-5 ${
        fullWidth ? "w-full" : ""
      }`}
    >
      <div className="text-sm font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </div>
      <div className="mt-2 wrap-break-word text-base font-semibold text-gray-900">
        {value}
      </div>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
      </label>
      {children}
    </div>
  );
}