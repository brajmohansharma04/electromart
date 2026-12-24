"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { 
  ArrowLeftRight, 
  Trash2, 
  ShoppingCart, 
  Star, 
  Check, 
  X, 
  Plus, 
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { useStore } from "@/providers/StoreProvider";
import { formatCurrency } from "@/utils/formatCurrency";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import { Product } from "@/types/product.types";

interface SpecRow {
  label: string;
  key: string;
  format?: (val: unknown) => string;
  render?: (p: Product) => React.ReactNode;
}

function getProductField(product: Product, key: string): unknown {
  return (product as unknown as Record<string, unknown>)[key];
}

export default function ComparePage() {
  const { comparisonList, removeFromCompare, clearCompare, addToCart, isHydrated } = useStore();
  const [highlightDifferences, setHighlightDifferences] = useState(false);
  const [addedIds, setAddedIds] = useState<{ [key: string]: boolean }>({});

  const handleAddToCart = (product: Product) => {
    addToCart(product, 1);
    setAddedIds((prev) => ({ ...prev, [product.id]: true }));
    setTimeout(() => {
      setAddedIds((prev) => ({ ...prev, [product.id]: false }));
    }, 1800);
  };

  if (!isHydrated) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (comparisonList.length === 0) {
    return (
      <div className="bg-slate-50 min-h-[70vh] py-12">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="bg-white rounded-3xl p-10 sm:p-14 border border-slate-200/80 shadow-sm">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-6">
              <ArrowLeftRight className="h-10 w-10" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3">
              No Products Selected for Comparison
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-md mx-auto mb-8">
              Select up to 4 electronic gadgets across Smartphones, Laptops, Audio, or Accessories to compare prices, ratings, and technical specifications side by side.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/25 active:scale-95 transition-all"
            >
              <ShoppingCart className="h-4 w-4" />
              <span>Browse Products</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Define specs rows
  const specRows: SpecRow[] = [
    { label: "Category", key: "category", format: (val: unknown) => val ? String(val).replace(/-/g, " ").toUpperCase() : "N/A" },
    { label: "Brand", key: "brand", format: (val: unknown) => (typeof val === "string" && val) ? val : "ElectroMart" },
    { 
      label: "Customer Rating", 
      key: "rating", 
      render: (p: Product) => (
        <div className="flex items-center gap-1.5 justify-center">
          <div className="flex items-center text-amber-500">
            <Star className="h-4 w-4 fill-current" />
            <span className="ml-1 font-bold text-slate-900">{p.rating?.toFixed(1) || "4.8"}</span>
          </div>
          <span className="text-xs text-slate-500">({p.reviewCount || 0} reviews)</span>
        </div>
      )
    },
    { 
      label: "Stock & Availability", 
      key: "stock", 
      render: (p: Product) => (
        <span className={`inline-flex items-center gap-1.5 font-bold text-xs ${p.stock > 0 ? "text-emerald-600" : "text-rose-500"}`}>
          {p.stock > 0 ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span>In Stock ({p.stock} units)</span>
            </>
          ) : (
            <>
              <XCircle className="h-4 w-4 text-rose-500" />
              <span>Out of Stock</span>
            </>
          )}
        </span>
      )
    },
    { 
      label: "Warranty & Assurance", 
      key: "warranty", 
      format: (val: unknown) => (typeof val === "string" && val) ? val : "1 Year Manufacturer Brand Warranty" 
    },
    { 
      label: "Condition", 
      key: "productType", 
      format: (val: unknown) => val === "used" ? "Certified Refurbished (30-Pt Tested)" : "Brand New Original" 
    },
    { 
      label: "Delivery Option", 
      key: "delivery", 
      format: () => "Free Fast Express Delivery in 2-3 Days" 
    },
    { 
      label: "Return Policy", 
      key: "return", 
      format: () => "7 Days Easy Replacement Guarantee" 
    },
  ];

  // Helper to check if row has difference
  const isRowDifferent = (row: typeof specRows[0]) => {
    if (comparisonList.length <= 1) return false;
    const values = comparisonList.map((p: Product) => {
      const val = getProductField(p, row.key);
      if (row.format) return row.format(val);
      return val;
    });
    return new Set(values).size > 1;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
              { label: "Compare Products", href: "/compare" },
            ]}
          />
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                  <ArrowLeftRight className="h-5 w-5" />
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Product Comparison
                </h1>
              </div>
              <p className="mt-1 text-xs sm:text-sm text-slate-600">
                Comparing {comparisonList.length} of max 4 electronic products side by side.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Highlight differences toggle */}
              <button
                type="button"
                onClick={() => setHighlightDifferences(!highlightDifferences)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                  highlightDifferences
                    ? "bg-amber-500 text-white border-amber-500 shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{highlightDifferences ? "Differences Highlighted" : "Highlight Differences"}</span>
              </button>

              {/* Clear all */}
              <button
                type="button"
                onClick={clearCompare}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All</span>
              </button>

              {/* Add more products link */}
              {comparisonList.length < 4 && (
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 text-white hover:bg-blue-500 shadow-sm transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add More</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comparison Table Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70">
                  <th className="p-5 text-left text-xs font-extrabold text-slate-500 uppercase tracking-wider w-48 min-w-[180px]">
                    Product Overview
                  </th>
                  {comparisonList.map((product) => (
                    <th key={product.id} className="p-5 text-center min-w-[240px] max-w-[280px] align-top">
                      <div className="flex flex-col items-center">
                        {/* Remove button */}
                        <div className="w-full flex justify-end mb-2">
                          <button
                            type="button"
                            onClick={() => removeFromCompare(product.id)}
                            aria-label={`Remove ${product.name}`}
                            className="p-1 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Image */}
                        <div className="relative w-36 h-36 rounded-2xl bg-slate-100/80 p-2 overflow-hidden mb-3 border border-slate-200/60">
                          {product.images?.[0] ? (
                            <Image
                              src={product.images[0]}
                              alt={product.name}
                              fill
                              className="object-cover rounded-xl"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-medium">
                              No Image
                            </div>
                          )}
                        </div>

                        {/* Title */}
                        <Link
                          href={`/products/${product.slug || product.id}`}
                          className="font-extrabold text-sm text-slate-900 hover:text-blue-600 transition-colors line-clamp-2 h-10 mb-2"
                        >
                          {product.name}
                        </Link>

                        {/* Price */}
                        <div className="flex items-baseline gap-2 mb-4">
                          <span className="text-xl font-extrabold text-blue-600">
                            {formatCurrency(product.price)}
                          </span>
                          {product.originalPrice > product.price && (
                            <span className="text-xs text-slate-400 line-through">
                              {formatCurrency(product.originalPrice)}
                            </span>
                          )}
                        </div>

                        {/* Add to Cart CTA */}
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          disabled={product.stock <= 0}
                          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                            addedIds[product.id]
                              ? "bg-emerald-600 text-white"
                              : product.stock > 0
                              ? "bg-blue-600 hover:bg-blue-500 text-white shadow-md shadow-blue-600/20 active:scale-95"
                              : "bg-slate-200 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          {addedIds[product.id] ? (
                            <>
                              <Check className="h-4 w-4" />
                              <span>Added to Cart</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-4 w-4" />
                              <span>{product.stock > 0 ? "Add to Cart" : "Out of Stock"}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </th>
                  ))}

                  {/* Empty slots if less than 4 */}
                  {Array.from({ length: 4 - comparisonList.length }).map((_, idx) => (
                    <th key={`empty-${idx}`} className="p-5 text-center min-w-[200px] border-l border-dashed border-slate-200 align-middle">
                      <div className="py-12 flex flex-col items-center justify-center text-slate-400">
                        <div className="w-12 h-12 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center mb-3">
                          <Plus className="h-6 w-6 text-slate-400" />
                        </div>
                        <p className="text-xs font-semibold text-slate-500 mb-2">Slot {comparisonList.length + idx + 1} Open</p>
                        <Link
                          href="/shop"
                          className="text-xs font-bold text-blue-600 hover:underline"
                        >
                          Add Product
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {/* Description summary */}
                <tr className="border-b border-slate-100 hover:bg-slate-50/50">
                  <td className="p-4 text-xs font-bold text-slate-700 bg-slate-50/40">
                    Key Highlights
                  </td>
                  {comparisonList.map((product) => (
                    <td key={`desc-${product.id}`} className="p-4 text-xs text-slate-600 text-left align-top leading-relaxed">
                      {product.description || "Top rated electronic device with robust build quality and warranty."}
                    </td>
                  ))}
                  {Array.from({ length: 4 - comparisonList.length }).map((_, idx) => (
                    <td key={`desc-empty-${idx}`} className="p-4 text-center text-slate-300 text-xs">
                      —
                    </td>
                  ))}
                </tr>

                {/* Specs rows */}
                {specRows.map((row) => {
                  const differs = highlightDifferences && isRowDifferent(row);
                  return (
                    <tr
                      key={row.key}
                      className={`border-b border-slate-100 transition-colors ${
                        differs ? "bg-amber-50/80 font-medium" : "hover:bg-slate-50/50"
                      }`}
                    >
                      <td className="p-4 text-xs font-bold text-slate-700 bg-slate-50/40 flex items-center gap-1.5">
                        <span>{row.label}</span>
                        {differs && (
                          <span className="text-[10px] bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                            Diff
                          </span>
                        )}
                      </td>
                      {comparisonList.map((product) => (
                        <td
                          key={`${row.key}-${product.id}`}
                          className="p-4 text-xs text-slate-800 text-center align-middle"
                        >
                          {row.render
                            ? row.render(product)
                            : row.format
                            ? row.format(getProductField(product, row.key))
                            : String(getProductField(product, row.key) ?? "—")}
                        </td>
                      ))}
                      {Array.from({ length: 4 - comparisonList.length }).map((_, idx) => (
                        <td key={`${row.key}-empty-${idx}`} className="p-4 text-center text-slate-300 text-xs">
                          —
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
