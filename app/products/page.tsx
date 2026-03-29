"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthReady } from "@/hooks/use-auth-ready";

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

type EditingCartItem = {
  index: number;
  item: CartItem;
};

function formatCurrency(value: number) {
  return `₹${value.toFixed(2)}`;
}

export default function ProductsPage() {
  const router = useRouter();

  const [productTypes, setProductTypes] = useState<ProductType[]>([]);
  const [colors, setColors] = useState<Color[]>([]);
  const [cuts, setCuts] = useState<Cut[]>([]);
  const [productTypeColors, setProductTypeColors] = useState<ProductTypeColor[]>([]);
  const [productTypeCutPrices, setProductTypeCutPrices] = useState<ProductTypeCutPrice[]>([]);
  const [productTypeColorCuts, setProductTypeColorCuts] = useState<ProductTypeColorCut[]>([]);

  const [selectedProductTypeId, setSelectedProductTypeId] = useState<number | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<number | null>(null);
  const [selectedCutId, setSelectedCutId] = useState<number | null>(null);
  const [meters, setMeters] = useState("1");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [editingCartIndex, setEditingCartIndex] = useState<number | null>(null);

  const { loading: authLoading, userId } = useAuthReady();

  useEffect(() => {
  if (!userId) return;

  async function loadData() {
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

    await fetchCatalog();
  }

  loadData();
}, [userId]);

  async function fetchCatalog() {
    const supabase = createClient();

    try {
      setLoading(true);
      setMessage("");

      const [
        productTypesResult,
        colorsResult,
        cutsResult,
        productTypeColorsResult,
        productTypeCutPricesResult,
        productTypeColorCutsResult,
      ] = await Promise.all([
        supabase.from("product_types").select("*").order("name", { ascending: true }),
        supabase.from("colors").select("*").order("color_code", { ascending: true }),
        supabase.from("cuts").select("*").order("cut_size", { ascending: true }),
        supabase.from("product_type_colors").select("*"),
        supabase.from("product_type_cut_prices").select("*"),
        supabase.from("product_type_color_cuts").select("*"),
      ]);

      if (productTypesResult.error) throw productTypesResult.error;
      if (colorsResult.error) throw colorsResult.error;
      if (cutsResult.error) throw cutsResult.error;
      if (productTypeColorsResult.error) throw productTypeColorsResult.error;
      if (productTypeCutPricesResult.error) throw productTypeCutPricesResult.error;
      if (productTypeColorCutsResult.error) throw productTypeColorCutsResult.error;

      const fetchedProductTypes = (productTypesResult.data as ProductType[]) || [];
      const fetchedColors = (colorsResult.data as Color[]) || [];
      const fetchedCuts = (cutsResult.data as Cut[]) || [];
      const fetchedProductTypeColors =
        (productTypeColorsResult.data as ProductTypeColor[]) || [];
      const fetchedProductTypeCutPrices =
        (productTypeCutPricesResult.data as ProductTypeCutPrice[]) || [];
      const fetchedProductTypeColorCuts =
        (productTypeColorCutsResult.data as ProductTypeColorCut[]) || [];

      setProductTypes(fetchedProductTypes);
      setColors(fetchedColors);
      setCuts(fetchedCuts);
      setProductTypeColors(fetchedProductTypeColors);
      setProductTypeCutPrices(fetchedProductTypeCutPrices);
      setProductTypeColorCuts(fetchedProductTypeColorCuts);

      const editingRaw = localStorage.getItem("editingCartItem");

      if (editingRaw) {
        const editingData: EditingCartItem = JSON.parse(editingRaw);

        setEditingCartIndex(editingData.index);
        setSelectedProductTypeId(editingData.item.productTypeId);
        setSelectedColorId(editingData.item.colorId);
        setSelectedCutId(editingData.item.cutId);
        setMeters(String(editingData.item.meters));
        setMessage("Edit your item and update the cart.");
      } else if (fetchedProductTypes.length > 0) {
        setSelectedProductTypeId(fetchedProductTypes[0].id);
      }
    } catch (error) {
      console.error("Catalog fetch error:", error);
      setMessage("Failed to load products.");
    } finally {
      setLoading(false);
    }
  }

  const availableColorIdsForType = useMemo(() => {
    if (!selectedProductTypeId) return [];
    return productTypeColors
      .filter((item) => item.product_type_id === selectedProductTypeId)
      .map((item) => item.color_id);
  }, [selectedProductTypeId, productTypeColors]);

  const availableCutIdsForType = useMemo(() => {
    if (!selectedProductTypeId) return [];
    return productTypeCutPrices
      .filter((item) => item.product_type_id === selectedProductTypeId)
      .map((item) => item.cut_id);
  }, [selectedProductTypeId, productTypeCutPrices]);

  const availableColors = useMemo(() => {
    if (!selectedProductTypeId) return [];

    if (selectedCutId) {
      const validColorIds = productTypeColorCuts
        .filter(
          (item) =>
            item.product_type_id === selectedProductTypeId &&
            item.cut_id === selectedCutId
        )
        .map((item) => item.color_id);

      return colors.filter(
        (color) =>
          availableColorIdsForType.includes(color.id) &&
          validColorIds.includes(color.id)
      );
    }

    return colors.filter((color) => availableColorIdsForType.includes(color.id));
  }, [
    selectedProductTypeId,
    selectedCutId,
    colors,
    availableColorIdsForType,
    productTypeColorCuts,
  ]);

  const availableCuts = useMemo(() => {
    if (!selectedProductTypeId) return [];

    if (selectedColorId) {
      const validCutIds = productTypeColorCuts
        .filter(
          (item) =>
            item.product_type_id === selectedProductTypeId &&
            item.color_id === selectedColorId
        )
        .map((item) => item.cut_id);

      return cuts.filter(
        (cut) =>
          availableCutIdsForType.includes(cut.id) &&
          validCutIds.includes(cut.id)
      );
    }

    return cuts.filter((cut) => availableCutIdsForType.includes(cut.id));
  }, [
    selectedProductTypeId,
    selectedColorId,
    cuts,
    availableCutIdsForType,
    productTypeColorCuts,
  ]);

  const selectedProductType = productTypes.find((item) => item.id === selectedProductTypeId);
  const selectedColor = colors.find((item) => item.id === selectedColorId);
  const selectedCut = cuts.find((item) => item.id === selectedCutId);

  const selectedCutPrice = productTypeCutPrices.find(
    (item) =>
      item.product_type_id === selectedProductTypeId &&
      item.cut_id === selectedCutId
  );

  const isValidCombination = productTypeColorCuts.some(
    (item) =>
      item.product_type_id === selectedProductTypeId &&
      item.color_id === selectedColorId &&
      item.cut_id === selectedCutId
  );

  const metersValue = Number(meters) || 0;
  const totalPrice =
    selectedCutPrice && isValidCombination ? metersValue * selectedCutPrice.price_per_meter : 0;

  function resetSelectionsForType(productTypeId: number) {
    setSelectedProductTypeId(productTypeId);
    setSelectedColorId(null);
    setSelectedCutId(null);
    setMeters("1");
    setMessage("");
  }

  function handleColorChange(colorId: number) {
    setSelectedColorId(colorId);
    setMessage("");

    if (
      selectedCutId &&
      !productTypeColorCuts.some(
        (item) =>
          item.product_type_id === selectedProductTypeId &&
          item.color_id === colorId &&
          item.cut_id === selectedCutId
      )
    ) {
      setSelectedCutId(null);
    }
  }

  function handleCutChange(cutId: number) {
    setSelectedCutId(cutId);
    setMessage("");

    if (
      selectedColorId &&
      !productTypeColorCuts.some(
        (item) =>
          item.product_type_id === selectedProductTypeId &&
          item.color_id === selectedColorId &&
          item.cut_id === cutId
      )
    ) {
      setSelectedColorId(null);
    }
  }

  function handleAddOrUpdateCart() {
    if (
      !selectedProductType ||
      !selectedColor ||
      !selectedCut ||
      !selectedCutPrice ||
      !isValidCombination ||
      metersValue <= 0
    ) {
      setMessage("Please select a valid product type, color, cut size, and meters.");
      return;
    }

    const updatedItem: CartItem = {
      id: editingCartIndex !== null ? crypto.randomUUID() : crypto.randomUUID(),
      productTypeId: selectedProductType.id,
      type: selectedProductType.name,
      colorId: selectedColor.id,
      colorCode: selectedColor.color_code,
      colorName: selectedColor.color_name,
      cutId: selectedCut.id,
      cutSize: selectedCut.cut_size,
      meters: metersValue,
      pricePerMeter: selectedCutPrice.price_per_meter,
      totalPrice,
    };

    const existingCart = localStorage.getItem("cart");
    const parsedCart: CartItem[] = existingCart ? JSON.parse(existingCart) : [];

    if (editingCartIndex !== null) {
      parsedCart[editingCartIndex] = updatedItem;
      localStorage.setItem("cart", JSON.stringify(parsedCart));
      localStorage.removeItem("editingCartItem");
      setEditingCartIndex(null);
      setMessage("Cart item updated successfully.");
    } else {
      parsedCart.push(updatedItem);
      localStorage.setItem("cart", JSON.stringify(parsedCart));
      setMessage("Item added to cart successfully.");
    }

    setSelectedColorId(null);
    setSelectedCutId(null);
    setMeters("1");

    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    });
  }

  if (authLoading || loading) {
    return (
      <div className="space-y-8">
        <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
          <h1 className="text-3xl font-bold">Products</h1>
          <p className="mt-2 text-gray-600">Loading product catalog...</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="h-6 w-40 animate-pulse rounded bg-gray-200" />
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-24 animate-pulse rounded-2xl bg-gray-100" />
              ))}
            </div>
            <div className="mt-8 h-40 animate-pulse rounded-2xl bg-gray-100" />
            <div className="mt-6 h-40 animate-pulse rounded-2xl bg-gray-100" />
          </div>

          <div className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="h-6 w-32 animate-pulse rounded bg-gray-200" />
            <div className="mt-6 space-y-4">
              {[1, 2, 3, 4, 5].map((item) => (
                <div key={item} className="h-14 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          </div>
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
              Customer Product Selection
            </div>
            <h1 className="text-4xl font-bold leading-tight">
              Choose the exact lace combination you need.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-white/80">
              Select product type, available color, valid cut size, and quantity in meters.
              Pricing is based on product type and cut size.
            </p>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/10 p-6 backdrop-blur-sm">
            <h2 className="text-xl font-semibold">Selection rules</h2>
            <div className="mt-4 space-y-3 text-sm text-white/80">
              <p>• Not every color is available for every product type.</p>
              <p>• Not every cut size is available for every color.</p>
              <p>• Price depends on product type and cut size only.</p>
              <p>• Quantity is entered in meters.</p>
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

      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-8">
          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-gray-900">1. Select Product Type</h2>
              <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                Required
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {productTypes.map((productType) => {
                const isSelected = selectedProductTypeId === productType.id;

                return (
                  <button
                    key={productType.id}
                    onClick={() => resetSelectionsForType(productType.id)}
                    className={`rounded-2xl border p-5 text-left transition ${
                      isSelected
                        ? "border-[#408A71] bg-[#f4faf7] shadow-sm"
                        : "border-[#d7e9e1] bg-white hover:border-[#408A71]"
                    }`}
                  >
                    <div className="text-lg font-semibold text-gray-900">
                      {productType.name}
                    </div>
                    <div className="mt-2 text-sm text-gray-600">
                      Browse available colors and cut sizes.
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-gray-900">2. Select Color</h2>
              <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                Available options only
              </span>
            </div>

            {availableColors.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d7e9e1] p-6 text-sm text-gray-600">
                No colors are available for the selected combination yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {availableColors.map((color) => {
                  const isSelected = selectedColorId === color.id;

                  return (
                    <button
                      key={color.id}
                      onClick={() => handleColorChange(color.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? "border-[#408A71] bg-[#f4faf7] shadow-sm"
                          : "border-[#d7e9e1] bg-white hover:border-[#408A71]"
                      }`}
                    >
                      <div className="text-sm font-semibold text-[#285A48]">
                        {color.color_code}
                      </div>
                      <div className="mt-1 text-base font-semibold text-gray-900">
                        {color.color_name}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-gray-900">3. Select Cut Size</h2>
              <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                Price-based
              </span>
            </div>

            {availableCuts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#d7e9e1] p-6 text-sm text-gray-600">
                No cut sizes are available for the selected combination yet.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-4">
                {availableCuts.map((cut) => {
                  const isSelected = selectedCutId === cut.id;
                  const cutPrice = productTypeCutPrices.find(
                    (item) =>
                      item.product_type_id === selectedProductTypeId &&
                      item.cut_id === cut.id
                  );

                  return (
                    <button
                      key={cut.id}
                      onClick={() => handleCutChange(cut.id)}
                      className={`rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? "border-[#408A71] bg-[#f4faf7] shadow-sm"
                          : "border-[#d7e9e1] bg-white hover:border-[#408A71]"
                      }`}
                    >
                      <div className="text-base font-semibold text-gray-900">
                        {cut.cut_size} cut
                      </div>
                      <div className="mt-1 text-sm text-gray-600">
                        {cutPrice
                          ? `${formatCurrency(cutPrice.price_per_meter)} / meter`
                          : "No price"}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-3xl bg-white/95 p-8 shadow-lg">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-gray-900">4. Enter Quantity</h2>
              <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                In meters
              </span>
            </div>

            <div className="max-w-md space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                Quantity (meters)
              </label>
              <input
                type="number"
                min="0.5"
                step="0.5"
                value={meters}
                onChange={(e) => {
                  setMeters(e.target.value);
                  setMessage("");
                }}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none"
                placeholder="Enter quantity in meters"
              />
              <p className="text-sm text-gray-500">
                Example: 0.5, 1, 1.5, 2, 2.5 meters
              </p>
            </div>
          </section>
        </div>

        <aside className="space-y-8">
          <section className="rounded-3xl bg-white/95 p-8 shadow-lg lg:sticky lg:top-28">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-semibold text-gray-900">Order Summary</h2>
              <span className="rounded-full bg-[#EAF4F0] px-3 py-1 text-xs font-semibold text-[#285A48]">
                Live
              </span>
            </div>

            <div className="space-y-4 text-sm text-gray-700">
              <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                <span>Product Type</span>
                <span className="font-medium text-gray-900">
                  {selectedProductType?.name || "-"}
                </span>
              </div>

              <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                <span>Color</span>
                <span className="font-medium text-gray-900">
                  {selectedColor
                    ? `${selectedColor.color_code} - ${selectedColor.color_name}`
                    : "-"}
                </span>
              </div>

              <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                <span>Cut Size</span>
                <span className="font-medium text-gray-900">
                  {selectedCut ? `${selectedCut.cut_size} cut` : "-"}
                </span>
              </div>

              <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                <span>Price / meter</span>
                <span className="font-medium text-gray-900">
                  {selectedCutPrice ? formatCurrency(selectedCutPrice.price_per_meter) : "-"}
                </span>
              </div>

              <div className="flex justify-between border-b border-[#e4efe9] pb-3">
                <span>Quantity</span>
                <span className="font-medium text-gray-900">
                  {metersValue > 0 ? `${metersValue} meters` : "-"}
                </span>
              </div>

              <div className="flex justify-between pt-2 text-lg font-bold text-gray-900">
                <span>Total</span>
                <span>{selectedCutPrice && isValidCombination ? formatCurrency(totalPrice) : "-"}</span>
              </div>
            </div>

            <div className="mt-8 space-y-3">
              <button
                onClick={handleAddOrUpdateCart}
                className="w-full rounded-xl bg-[#408A71] px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-[#285A48]"
              >
                {editingCartIndex !== null ? "Update Cart Item" : "Add to Cart"}
              </button>

              <button
                onClick={() => router.replace("/cart")}
                className="w-full rounded-xl border border-[#cfe3db] px-5 py-3.5 text-sm font-semibold text-[#285A48] transition hover:bg-[#f4faf7]"
              >
                Go to Cart
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}