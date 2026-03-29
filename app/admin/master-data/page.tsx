"use client";

import { useEffect, useState } from "react";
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

export default function MasterDataPage() {
  const { loading: guardLoading, isAdmin } = useAdminGuard();

  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);

  const [newProductType, setNewProductType] = useState("");
  const [newColorCode, setNewColorCode] = useState("");
  const [newColorName, setNewColorName] = useState("");
  const [newCutSize, setNewCutSize] = useState("");

  const [editingProductTypeId, setEditingProductTypeId] = useState<number | null>(null);
  const [editingProductTypeName, setEditingProductTypeName] = useState("");

  const [editingColorId, setEditingColorId] = useState<number | null>(null);
  const [editingColorCode, setEditingColorCode] = useState("");
  const [editingColorName, setEditingColorName] = useState("");

  const [editingCutId, setEditingCutId] = useState<number | null>(null);
  const [editingCutSize, setEditingCutSize] = useState("");

  const [message, setMessage] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      fetchInitialData();
    }
  }, [isAdmin]);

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

      setProductTypes((productTypesResult.data as ProductType[]) || []);
      setColors((colorsResult.data as Color[]) || []);
      setCuts((cutsResult.data as Cut[]) || []);
    } catch (error) {
      console.error("Fetch initial data error:", error);
      setMessage("Failed to load product data.");
    } finally {
      setLoadingData(false);
    }
  }

  async function handleAddProductType(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    if (!newProductType.trim()) {
      setMessage("Please enter a product type name.");
      return;
    }

    const supabase = createClient();

    try {
      setSaving(true);
      setMessage("");

      const { error } = await supabase.from("product_types").insert({
        name: newProductType.trim(),
      });

      if (error) throw error;

      setNewProductType("");
      setMessage("Product type added successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to add product type.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateProductType(id: number) {
    if (!editingProductTypeName.trim()) {
      setMessage("Please enter a valid product type name.");
      return;
    }

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase
        .from("product_types")
        .update({ name: editingProductTypeName.trim() })
        .eq("id", id);

      if (error) throw error;

      setEditingProductTypeId(null);
      setEditingProductTypeName("");
      setMessage("Product type updated successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to update product type.");
    }
  }

  async function handleDeleteProductType(id: number) {
    const confirmed = window.confirm(
      "Delete this product type? Related availability and pricing mappings will also be removed."
    );
    if (!confirmed) return;

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase.from("product_types").delete().eq("id", id);

      if (error) throw error;

      setMessage("Product type deleted successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to delete product type.");
    }
  }

  async function handleAddColor(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    if (!newColorCode.trim() || !newColorName.trim()) {
      setMessage("Please enter both color code and color name.");
      return;
    }

    const supabase = createClient();

    try {
      setSaving(true);
      setMessage("");

      const { error } = await supabase.from("colors").insert({
        color_code: newColorCode.trim(),
        color_name: newColorName.trim(),
      });

      if (error) throw error;

      setNewColorCode("");
      setNewColorName("");
      setMessage("Color added successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to add color.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateColor(id: number) {
    if (!editingColorCode.trim() || !editingColorName.trim()) {
      setMessage("Please enter valid color values.");
      return;
    }

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase
        .from("colors")
        .update({
          color_code: editingColorCode.trim(),
          color_name: editingColorName.trim(),
        })
        .eq("id", id);

      if (error) throw error;

      setEditingColorId(null);
      setEditingColorCode("");
      setEditingColorName("");
      setMessage("Color updated successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to update color.");
    }
  }

  async function handleDeleteColor(id: number) {
    const confirmed = window.confirm(
      "Delete this color? Related availability mappings will also be removed."
    );
    if (!confirmed) return;

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase.from("colors").delete().eq("id", id);

      if (error) throw error;

      setMessage("Color deleted successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to delete color.");
    }
  }

  async function handleAddCut(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;

    if (!newCutSize.trim()) {
      setMessage("Please enter a cut size.");
      return;
    }

    const supabase = createClient();

    try {
      setSaving(true);
      setMessage("");

      const { error } = await supabase.from("cuts").insert({
        cut_size: newCutSize.trim(),
      });

      if (error) throw error;

      setNewCutSize("");
      setMessage("Cut size added successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to add cut size.");
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateCut(id: number) {
    if (!editingCutSize.trim()) {
      setMessage("Please enter a valid cut size.");
      return;
    }

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase
        .from("cuts")
        .update({ cut_size: editingCutSize.trim() })
        .eq("id", id);

      if (error) throw error;

      setEditingCutId(null);
      setEditingCutSize("");
      setMessage("Cut size updated successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to update cut size.");
    }
  }

  async function handleDeleteCut(id: number) {
    const confirmed = window.confirm(
      "Delete this cut size? Related pricing and availability mappings will also be removed."
    );
    if (!confirmed) return;

    const supabase = createClient();

    try {
      setMessage("");

      const { error } = await supabase.from("cuts").delete().eq("id", id);

      if (error) throw error;

      setMessage("Cut size deleted successfully.");
      await fetchInitialData();
    } catch (error: any) {
      console.error(error);
      setMessage(error.message || "Failed to delete cut size.");
    }
  }

  if (guardLoading || loadingData) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Product Data</h1>
          <p className="mt-2 text-gray-600">Loading product data...</p>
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
              Product Data
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Manage the product building blocks used in your catalog.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Add, edit, and remove product types, colors, and cut sizes before assigning
              them in Product Availability.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Quick overview</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Product types: {productTypes.length}</p>
              <p>• Colors: {colors.length}</p>
              <p>• Cut sizes: {cuts.length}</p>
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
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-gray-900">Product Types</h2>
          <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
            Base catalog item
          </span>
        </div>

        <form onSubmit={handleAddProductType} className="mb-6 flex gap-4">
          <input
            type="text"
            value={newProductType}
            onChange={(e) => {
              setNewProductType(e.target.value);
              setMessage("");
            }}
            placeholder="Add new product type"
            className="flex-1 rounded-xl border border-gray-300 px-4 py-3 outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#408A71] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#285A48] disabled:opacity-70"
          >
            Add
          </button>
        </form>

        <DataTable
          headers={["Name", "Actions"]}
          emptyMessage="No product types found."
          rows={productTypes.map((item) => [
            editingProductTypeId === item.id ? (
              <input
                key={`edit-${item.id}`}
                value={editingProductTypeName}
                onChange={(e) => setEditingProductTypeName(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            ) : (
              item.name
            ),
            editingProductTypeId === item.id ? (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleUpdateProductType(item.id)}
                  className="rounded border border-green-300 px-3 py-1 text-green-700 hover:bg-green-50"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingProductTypeId(null);
                    setEditingProductTypeName("");
                  }}
                  className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setEditingProductTypeId(item.id);
                    setEditingProductTypeName(item.name);
                  }}
                  className="rounded border border-blue-300 px-3 py-1 text-blue-700 hover:bg-blue-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteProductType(item.id)}
                  className="rounded border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ),
          ])}
        />
      </section>

      <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-gray-900">Colors</h2>
          <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
            Color library
          </span>
        </div>

        <form
          onSubmit={handleAddColor}
          className="mb-6 grid gap-4 md:grid-cols-[1fr_1fr_auto]"
        >
          <input
            type="text"
            value={newColorCode}
            onChange={(e) => {
              setNewColorCode(e.target.value);
              setMessage("");
            }}
            placeholder="Color code"
            className="rounded-xl border border-gray-300 px-4 py-3 outline-none"
          />
          <input
            type="text"
            value={newColorName}
            onChange={(e) => {
              setNewColorName(e.target.value);
              setMessage("");
            }}
            placeholder="Color name"
            className="rounded-xl border border-gray-300 px-4 py-3 outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#408A71] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#285A48] disabled:opacity-70"
          >
            Add
          </button>
        </form>

        <DataTable
          headers={["Color Code", "Color Name", "Actions"]}
          emptyMessage="No colors found."
          rows={colors.map((item) => [
            editingColorId === item.id ? (
              <input
                key={`code-${item.id}`}
                value={editingColorCode}
                onChange={(e) => setEditingColorCode(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            ) : (
              item.color_code
            ),
            editingColorId === item.id ? (
              <input
                key={`name-${item.id}`}
                value={editingColorName}
                onChange={(e) => setEditingColorName(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            ) : (
              item.color_name
            ),
            editingColorId === item.id ? (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleUpdateColor(item.id)}
                  className="rounded border border-green-300 px-3 py-1 text-green-700 hover:bg-green-50"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingColorId(null);
                    setEditingColorCode("");
                    setEditingColorName("");
                  }}
                  className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setEditingColorId(item.id);
                    setEditingColorCode(item.color_code);
                    setEditingColorName(item.color_name);
                  }}
                  className="rounded border border-blue-300 px-3 py-1 text-blue-700 hover:bg-blue-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteColor(item.id)}
                  className="rounded border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ),
          ])}
        />
      </section>

      <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-gray-900">Cut Sizes</h2>
          <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
            Size options
          </span>
        </div>

        <form onSubmit={handleAddCut} className="mb-6 flex gap-4">
          <input
            type="text"
            value={newCutSize}
            onChange={(e) => {
              setNewCutSize(e.target.value);
              setMessage("");
            }}
            placeholder="Add new cut size"
            className="flex-1 rounded-xl border border-gray-300 px-4 py-3 outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#408A71] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#285A48] disabled:opacity-70"
          >
            Add
          </button>
        </form>

        <DataTable
          headers={["Cut Size", "Actions"]}
          emptyMessage="No cut sizes found."
          rows={cuts.map((item) => [
            editingCutId === item.id ? (
              <input
                key={`cut-${item.id}`}
                value={editingCutSize}
                onChange={(e) => setEditingCutSize(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-2"
              />
            ) : (
              item.cut_size
            ),
            editingCutId === item.id ? (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => handleUpdateCut(item.id)}
                  className="rounded border border-green-300 px-3 py-1 text-green-700 hover:bg-green-50"
                >
                  Save
                </button>
                <button
                  onClick={() => {
                    setEditingCutId(null);
                    setEditingCutSize("");
                  }}
                  className="rounded border border-gray-300 px-3 py-1 hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <div key={`actions-${item.id}`} className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    setEditingCutId(item.id);
                    setEditingCutSize(item.cut_size);
                  }}
                  className="rounded border border-blue-300 px-3 py-1 text-blue-700 hover:bg-blue-50"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteCut(item.id)}
                  className="rounded border border-red-300 px-3 py-1 text-red-700 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            ),
          ])}
        />
      </section>
    </div>
  );
}

function DataTable({
  headers,
  rows,
  emptyMessage,
}: {
  headers: string[];
  rows: React.ReactNode[][];
  emptyMessage: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-200 text-sm">
        <thead>
          <tr className="bg-gray-50">
            {headers.map((header) => (
              <th key={header} className="border border-gray-200 px-4 py-3 text-left">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length > 0 ? (
            rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="border border-gray-200 px-4 py-3 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td
                colSpan={headers.length}
                className="border border-gray-200 px-4 py-6 text-center text-gray-500"
              >
                {emptyMessage}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}