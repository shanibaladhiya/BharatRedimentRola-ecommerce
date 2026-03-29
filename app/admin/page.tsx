"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAdminGuard } from "@/hooks/useAdminGuard";

type ProductType = {
  id: number;
  name: string;
};

type Color = {
  id: number;
  color_code: string;
  color_name: string;
};

type Cut = {
  id: number;
  cut_size: string;
};

type ProductTypeColor = {
  id: number;
  product_type_id: number;
  color_id: number;
};

type ProductTypeCutPrice = {
  id: number;
  product_type_id: number;
  cut_id: number;
  price_per_meter: number;
};

type ProductTypeColorCut = {
  id: number;
  product_type_id: number;
  color_id: number;
  cut_id: number;
};

export default function AdminPage() {
  const { loading: guardLoading, isAdmin } = useAdminGuard();

  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [productTypeColors, setProductTypeColors] = useState<ProductTypeColor[]>([]);
  const [productTypeCutPrices, setProductTypeCutPrices] = useState<ProductTypeCutPrice[]>([]);
  const [productTypeColorCuts, setProductTypeColorCuts] = useState<ProductTypeColorCut[]>([]);
  const [selectedProductTypeId, setSelectedProductTypeId] = useState<number | null>(null);
  const [loadingData, setLoadingData] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (isAdmin) {
      fetchDashboardData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (selectedProductTypeId) {
      fetchSelectedProductTypeData(selectedProductTypeId);
    }
  }, [selectedProductTypeId]);

  async function fetchDashboardData() {
    const supabase = createClient();

    try {
      setLoadingData(true);
      setMessage("");

      const [productTypesResult, colorsResult, cutsResult] = await Promise.all([
        supabase.from("product_types").select("*").order("name", { ascending: true }),
        supabase.from("colors").select("*").order("color_code", { ascending: true }),
        supabase.from("cuts").select("*").order("cut_size", { ascending: true }),
      ]);

      if (productTypesResult.error) throw productTypesResult.error;
      if (colorsResult.error) throw colorsResult.error;
      if (cutsResult.error) throw cutsResult.error;

      const fetchedProductTypes = (productTypesResult.data as ProductType[]) || [];

      setProductTypes(fetchedProductTypes);
      setColors((colorsResult.data as Color[]) || []);
      setCuts((cutsResult.data as Cut[]) || []);

      if (fetchedProductTypes.length > 0) {
        setSelectedProductTypeId((current) =>
          current && fetchedProductTypes.some((item) => item.id === current)
            ? current
            : fetchedProductTypes[0].id
        );
      }
    } catch (error) {
      console.error("Dashboard fetch error:", error);
      setMessage("Failed to load dashboard data.");
    } finally {
      setLoadingData(false);
    }
  }

  async function fetchSelectedProductTypeData(productTypeId: number) {
    const supabase = createClient();

    try {
      const [colorsResult, cutPricesResult, colorCutsResult] = await Promise.all([
        supabase.from("product_type_colors").select("*").eq("product_type_id", productTypeId),
        supabase.from("product_type_cut_prices").select("*").eq("product_type_id", productTypeId),
        supabase.from("product_type_color_cuts").select("*").eq("product_type_id", productTypeId),
      ]);

      if (colorsResult.error) throw colorsResult.error;
      if (cutPricesResult.error) throw cutPricesResult.error;
      if (colorCutsResult.error) throw colorCutsResult.error;

      setProductTypeColors((colorsResult.data as ProductTypeColor[]) || []);
      setProductTypeCutPrices((cutPricesResult.data as ProductTypeCutPrice[]) || []);
      setProductTypeColorCuts((colorCutsResult.data as ProductTypeColorCut[]) || []);
    } catch (error) {
      console.error("Selected product type fetch error:", error);
      setMessage("Failed to load availability matrix.");
    }
  }

  const selectedProductTypeName = useMemo(() => {
    return productTypes.find((pt) => pt.id === selectedProductTypeId)?.name || "";
  }, [productTypes, selectedProductTypeId]);

  const assignedColorIds = new Set(productTypeColors.map((item) => item.color_id));
  const assignedCutIds = new Set(productTypeCutPrices.map((item) => item.cut_id));
  const assignedColorCutKeys = new Set(
    productTypeColorCuts.map((item) => `${item.color_id}-${item.cut_id}`)
  );

  const totalAvailableCombinations = productTypeColorCuts.length;

  if (guardLoading || loadingData) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <p className="mt-2 text-gray-600">Loading dashboard...</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
          ))}
        </div>
        <div className="h-96 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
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
              Admin Dashboard
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Review final product availability in one clear overview.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Check which product types are configured, how many colors and cuts are assigned,
              and review the final availability matrix used by customers.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick overview</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Product types: {productTypes.length}</p>
              <p>• Assigned colors: {assignedColorIds.size}</p>
              <p>• Assigned cuts: {assignedCutIds.size}</p>
              <p>• Available combinations: {totalAvailableCombinations}</p>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p className="text-sm font-medium text-red-600">{message}</p>
        </div>
      )}

      <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Product Availability Overview</h2>
            <p className="mt-2 text-sm text-gray-600">
              Select a product type to review the final color and cut combinations visible to customers.
            </p>
          </div>

          <div className="w-full md:max-w-sm">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select Product Type
            </label>
            <select
              value={selectedProductTypeId ?? ""}
              onChange={(e) => setSelectedProductTypeId(Number(e.target.value))}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
            >
              {productTypes.map((productType) => (
                <option key={productType.id} value={productType.id}>
                  {productType.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {selectedProductTypeId && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard label="Available Colors" value={assignedColorIds.size} />
              <StatCard label="Available Cuts" value={assignedCutIds.size} />
              <StatCard label="Active Combinations" value={totalAvailableCombinations} />
            </div>

            <div className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="text-xl font-semibold text-gray-900">
                Availability Matrix for {selectedProductTypeName}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Final available combinations of color and cut size.
              </p>

              <div className="mt-6 overflow-x-auto">
                <table className="min-w-full border border-gray-200 text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="border border-gray-200 px-4 py-3 text-left">
                        Color \ Cut
                      </th>
                      {cuts
                        .filter((cut) => assignedCutIds.has(cut.id))
                        .map((cut) => (
                          <th
                            key={cut.id}
                            className="border border-gray-200 px-4 py-3 text-center"
                          >
                            {cut.cut_size}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody>
                    {colors
                      .filter((color) => assignedColorIds.has(color.id))
                      .map((color) => (
                        <tr key={color.id}>
                          <td className="border border-gray-200 px-4 py-3 font-medium">
                            {color.color_code} - {color.color_name}
                          </td>

                          {cuts
                            .filter((cut) => assignedCutIds.has(cut.id))
                            .map((cut) => {
                              const key = `${color.id}-${cut.id}`;

                              return (
                                <td
                                  key={key}
                                  className="border border-gray-200 px-4 py-3 text-center"
                                >
                                  {assignedColorCutKeys.has(key) ? "✔" : "—"}
                                </td>
                              );
                            })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {assignedColorIds.size === 0 || assignedCutIds.size === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[#d7e9e1] p-6 text-sm text-gray-600">
                  This product type is not fully configured yet. Add colors, cuts, and combinations in
                  Product Data and Product Availability.
                </div>
              ) : null}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-[#d7e9e1] bg-[#fcfefd] p-5">
      <div className="text-sm font-semibold uppercase tracking-wide text-gray-500">{label}</div>
      <div className="mt-2 text-2xl font-bold text-gray-900">{value}</div>
    </div>
  );
}