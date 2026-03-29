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

export default function AvailabilityPage() {
  const { loading: guardLoading, isAdmin } = useAdminGuard();

  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);

  const [productTypeColors, setProductTypeColors] = useState<ProductTypeColor[]>([]);
  const [productTypeCutPrices, setProductTypeCutPrices] = useState<ProductTypeCutPrice[]>([]);
  const [productTypeColorCuts, setProductTypeColorCuts] = useState<ProductTypeColorCut[]>([]);

  const [selectedProductTypeId, setSelectedProductTypeId] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    if (isAdmin) {
      fetchInitialData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (selectedProductTypeId) {
      fetchSelectedProductTypeData(selectedProductTypeId);
    } else {
      setProductTypeColors([]);
      setProductTypeCutPrices([]);
      setProductTypeColorCuts([]);
    }
  }, [selectedProductTypeId]);

  async function fetchInitialData() {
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
      } else {
        setSelectedProductTypeId(null);
      }
    } catch (error) {
      console.error("Fetch initial data error:", error);
      setMessage("Failed to load product availability.");
    } finally {
      setLoadingData(false);
    }
  }

  async function fetchSelectedProductTypeData(productTypeId: number) {
    const supabase = createClient();

    try {
      setMessage("");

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
      console.error("Fetch selected product type data error:", error);
      setMessage("Failed to load selected product type configuration.");
    }
  }

  async function handleToggleColor(colorId: number, checked: boolean) {
    if (!selectedProductTypeId) return;

    const supabase = createClient();

    try {
      setMessage("");

      if (checked) {
        const { error } = await supabase.from("product_type_colors").insert({
          product_type_id: selectedProductTypeId,
          color_id: colorId,
        });

        if (error) throw error;
      } else {
        await supabase
          .from("product_type_color_cuts")
          .delete()
          .eq("product_type_id", selectedProductTypeId)
          .eq("color_id", colorId);

        const { error } = await supabase
          .from("product_type_colors")
          .delete()
          .eq("product_type_id", selectedProductTypeId)
          .eq("color_id", colorId);

        if (error) throw error;
      }

      setMessage("Color availability updated successfully.");
      await fetchSelectedProductTypeData(selectedProductTypeId);
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to update color availability.");
    }
  }

  async function handleSaveCutPrice(cutId: number, pricePerMeter: string) {
    if (!selectedProductTypeId) return;

    const supabase = createClient();
    const numericPrice = Number(pricePerMeter);

    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      setMessage("Please enter a valid price per meter.");
      return;
    }

    try {
      setMessage("");

      const existing = productTypeCutPrices.find((item) => item.cut_id === cutId);

      if (existing) {
        const { error } = await supabase
          .from("product_type_cut_prices")
          .update({ price_per_meter: numericPrice })
          .eq("id", existing.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("product_type_cut_prices").insert({
          product_type_id: selectedProductTypeId,
          cut_id: cutId,
          price_per_meter: numericPrice,
        });

        if (error) throw error;
      }

      setMessage("Cut price saved successfully.");
      await fetchSelectedProductTypeData(selectedProductTypeId);
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to save cut price.");
    }
  }

  async function handleRemoveCutPrice(cutId: number) {
    if (!selectedProductTypeId) return;

    const supabase = createClient();

    try {
      setMessage("");

      await supabase
        .from("product_type_color_cuts")
        .delete()
        .eq("product_type_id", selectedProductTypeId)
        .eq("cut_id", cutId);

      const { error } = await supabase
        .from("product_type_cut_prices")
        .delete()
        .eq("product_type_id", selectedProductTypeId)
        .eq("cut_id", cutId);

      if (error) throw error;

      setMessage("Cut price removed successfully.");
      await fetchSelectedProductTypeData(selectedProductTypeId);
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to remove cut price.");
    }
  }

  async function handleToggleColorCut(colorId: number, cutId: number, checked: boolean) {
    if (!selectedProductTypeId) return;

    const supabase = createClient();

    try {
      setMessage("");

      if (checked) {
        const { error } = await supabase.from("product_type_color_cuts").insert({
          product_type_id: selectedProductTypeId,
          color_id: colorId,
          cut_id: cutId,
        });

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("product_type_color_cuts")
          .delete()
          .eq("product_type_id", selectedProductTypeId)
          .eq("color_id", colorId)
          .eq("cut_id", cutId);

        if (error) throw error;
      }

      setMessage("Final availability updated successfully.");
      await fetchSelectedProductTypeData(selectedProductTypeId);
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to update final availability.");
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

  if (guardLoading || loadingData) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Product Availability</h1>
          <p className="mt-2 text-gray-600">Loading product availability...</p>
        </div>
        <div className="space-y-6">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-72 animate-pulse rounded-3xl bg-white/95 shadow-lg" />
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
              Product Availability
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Configure available colors, cuts, prices, and final combinations.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              This page controls what customers can actually select on the product page.
              Assign colors, cut prices, and valid color-cut combinations here.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick overview</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Product types: {productTypes.length}</p>
              <p>• Assigned colors: {assignedColorIds.size}</p>
              <p>• Assigned cuts: {assignedCutIds.size}</p>
              <p>• Final combinations: {productTypeColorCuts.length}</p>
            </div>
          </div>
        </div>
      </section>

      {message && (
        <div className="rounded-2xl bg-white/95 p-4 shadow-lg">
          <p
            className={`text-sm font-medium ${
              message.includes("successfully") ? "text-green-600" : "text-red-600"
            }`}
          >
            {message}
          </p>
        </div>
      )}

      <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-gray-900">Configuration Panel</h2>
            <p className="mt-2 text-sm text-gray-600">
              Select a product type and configure its customer-facing availability.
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
          <div className="space-y-8">
            <section className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="text-xl font-semibold text-gray-900">
                Available Colors for {selectedProductTypeName}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Choose which colors belong to this product type.
              </p>

              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {colors.map((color) => (
                  <label
                    key={color.id}
                    className="flex items-center gap-3 rounded-xl border border-gray-200 p-4"
                  >
                    <input
                      type="checkbox"
                      checked={assignedColorIds.has(color.id)}
                      onChange={(e) => handleToggleColor(color.id, e.target.checked)}
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {color.color_code} - {color.color_name}
                    </span>
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="text-xl font-semibold text-gray-900">
                Available Cuts and Prices for {selectedProductTypeName}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Set cut sizes and price per meter for this product type.
              </p>

              <div className="mt-6 space-y-4">
                {cuts.map((cut) => {
                  const existingCutPrice = productTypeCutPrices.find(
                    (item) => item.cut_id === cut.id
                  );

                  return (
                    <CutPriceRow
                      key={cut.id}
                      cut={cut}
                      initialPrice={existingCutPrice?.price_per_meter ?? ""}
                      isAssigned={assignedCutIds.has(cut.id)}
                      onSave={handleSaveCutPrice}
                      onRemove={handleRemoveCutPrice}
                    />
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-[#d7e9e1] p-5">
              <h3 className="text-xl font-semibold text-gray-900">
                Final Availability Matrix for {selectedProductTypeName}
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Mark only the color and cut combinations that are actually available.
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
                                  <input
                                    type="checkbox"
                                    checked={assignedColorCutKeys.has(key)}
                                    onChange={(e) =>
                                      handleToggleColorCut(color.id, cut.id, e.target.checked)
                                    }
                                  />
                                </td>
                              );
                            })}
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

function CutPriceRow({
  cut,
  initialPrice,
  isAssigned,
  onSave,
  onRemove,
}: {
  cut: Cut;
  initialPrice: number | string;
  isAssigned: boolean;
  onSave: (cutId: number, pricePerMeter: string) => Promise<void>;
  onRemove: (cutId: number) => Promise<void>;
}) {
  const [price, setPrice] = useState(String(initialPrice));

  useEffect(() => {
    setPrice(String(initialPrice));
  }, [initialPrice]);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-gray-200 p-4 md:flex-row md:items-center md:justify-between">
      <div className="font-medium text-gray-800">{cut.cut_size} cut</div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <input
          type="number"
          min="0.01"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Enter price per meter"
          className="w-48 rounded-lg border border-gray-300 px-4 py-2 outline-none"
        />

        <button
          onClick={() => onSave(cut.id, price)}
          className="rounded-lg bg-[#408A71] px-4 py-2 text-white hover:bg-[#285A48]"
        >
          {isAssigned ? "Update Price" : "Save Price"}
        </button>

        {isAssigned && (
          <button
            onClick={() => onRemove(cut.id)}
            className="rounded-lg border border-red-300 px-4 py-2 text-red-600 hover:bg-red-50"
          >
            Remove
          </button>
        )}
      </div>
    </div>
  );
}