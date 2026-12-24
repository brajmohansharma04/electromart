"use client";

import React from "react";
import { X, RotateCcw, Star, Check, Filter } from "lucide-react";
import { categories } from "@/data/categories";

export interface FilterState {
  searchQuery: string;
  category: string;
  brand: string;
  condition: string;
  minPrice: number;
  maxPrice: number;
  minRating: number;
  sortBy: string;
  inStockOnly?: boolean;
}

interface FilterSidebarProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  onClearFilters: () => void;
  availableBrands: string[];
  maxPriceLimit?: number;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function FilterSidebar({
  filters,
  setFilters,
  onClearFilters,
  availableBrands,
  maxPriceLimit = 150000,
  isMobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const handleCategoryChange = (slug: string) => {
    setFilters((prev) => ({
      ...prev,
      category: prev.category === slug ? "" : slug,
    }));
  };

  const handleBrandChange = (brand: string) => {
    setFilters((prev) => ({
      ...prev,
      brand: prev.brand === brand ? "" : brand,
    }));
  };

  const handleConditionChange = (cond: string) => {
    setFilters((prev) => ({
      ...prev,
      condition: prev.condition === cond ? "" : cond,
    }));
  };

  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    setFilters((prev) => ({
      ...prev,
      maxPrice: value,
    }));
  };

  const handleRatingChange = (rating: number) => {
    setFilters((prev) => ({
      ...prev,
      minRating: prev.minRating === rating ? 0 : rating,
    }));
  };

  const content = (
    <div className="flex flex-col gap-6 text-slate-800">
      {/* Top Header & Clear All */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
        <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
          <Filter className="h-4 w-4 text-blue-600" />
          <span>Shopping Filters</span>
        </h3>
        <button
          type="button"
          onClick={onClearFilters}
          className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Reset All</span>
        </button>
      </div>

      {/* 1. Availability / In-Stock Only */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
          Availability
        </h4>
        <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-colors cursor-pointer group">
          <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-900">
            In-Stock Items Only
          </span>
          <input
            type="checkbox"
            checked={Boolean(filters.inStockOnly)}
            onChange={(e) => setFilters((prev) => ({ ...prev, inStockOnly: e.target.checked }))}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 accent-blue-600 cursor-pointer"
          />
        </label>
      </div>

      {/* 2. Product Condition Filter */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
          Condition
        </h4>
        <div className="flex flex-col gap-1.5">
          {[
            { label: "All Items", value: "" },
            { label: "Brand New Only", value: "new" },
            { label: "Certified Refurbished", value: "used" },
          ].map((item) => {
            const isSelected = filters.condition === item.value;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleConditionChange(item.value)}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-all cursor-pointer text-left ${
                  isSelected
                    ? "bg-blue-600 text-white font-bold shadow-xs"
                    : "hover:bg-slate-100 text-slate-700 font-medium"
                }`}
              >
                <span>{item.label}</span>
                {isSelected && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Categories Filter */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
          Categories
        </h4>
        <div className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
          {categories.map((cat) => {
            const isSelected = filters.category === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.slug)}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-all cursor-pointer text-left ${
                  isSelected
                    ? "bg-blue-50 text-blue-700 font-bold border-l-4 border-blue-600 shadow-2xs"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                <span className="line-clamp-1">{cat.name}</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ml-1.5 ${
                  isSelected ? "bg-blue-200/70 text-blue-800" : "bg-slate-100 text-slate-500"
                }`}>
                  {cat.itemCount}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Price Filter Slider */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
            Price Range
          </h4>
          <span className="text-xs font-extrabold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-200">
            Up to ₹{filters.maxPrice.toLocaleString("en-IN")}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={maxPriceLimit}
          step={1000}
          value={filters.maxPrice}
          onChange={handlePriceChange}
          className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
        />
        <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mt-1">
          <span>₹500</span>
          <span>₹{maxPriceLimit.toLocaleString("en-IN")}</span>
        </div>
      </div>

      {/* 5. Brand Filter */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
          Brands
        </h4>
        <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
          {availableBrands.map((brand) => {
            const isSelected = filters.brand.toLowerCase() === brand.toLowerCase();
            return (
              <button
                key={brand}
                type="button"
                onClick={() => handleBrandChange(brand)}
                className={`px-3 py-1.5 text-xs rounded-xl border transition-all cursor-pointer font-semibold ${
                  isSelected
                    ? "border-blue-600 bg-blue-600 text-white shadow-xs"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-400 hover:bg-blue-50/50"
                }`}
              >
                {brand}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Customer Rating Filter */}
      <div>
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-2.5">
          Customer Rating
        </h4>
        <div className="flex flex-col gap-1.5">
          {[4.8, 4.5, 4.0].map((stars) => {
            const isSelected = filters.minRating === stars;
            return (
              <button
                key={stars}
                type="button"
                onClick={() => handleRatingChange(stars)}
                className={`flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-all cursor-pointer text-left ${
                  isSelected
                    ? "bg-blue-50 border border-blue-200 text-blue-900 font-bold"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <Star className={`h-3.5 w-3.5 fill-current ${isSelected ? "text-amber-500" : "text-amber-400"}`} />
                  <span>{stars} Stars & Above</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-blue-600" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar Container */}
      <aside className="hidden lg:block w-72 shrink-0 rounded-3xl bg-white border border-slate-200 p-5.5 h-fit shadow-xs sticky top-28">
        {content}
      </aside>

      {/* Mobile Modal Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative ml-auto flex h-full w-full max-w-xs flex-col bg-white p-6 shadow-2xl overflow-y-auto z-10 animate-in slide-in-from-right duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Filter className="h-5 w-5 text-blue-600" />
                <span>Filters</span>
              </h3>
              <button
                type="button"
                onClick={onCloseMobile}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {content}
            <div className="mt-8 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onCloseMobile}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-extrabold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 transition-colors cursor-pointer active:scale-95"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}