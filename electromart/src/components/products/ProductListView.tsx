"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { 
  Search, 
  SlidersHorizontal, 
  ArrowUpDown, 
  X, 
  PackageSearch, 
  LayoutGrid, 
  List, 
  Smartphone, 
  Laptop, 
  Headphones, 
  Watch, 
  Gamepad2, 
  Sparkles, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Star, 
  Zap, 
  Award,
  Layers,
  ChevronRight,
  TrendingUp,
  Percent,
  CheckCircle2,
  Lightbulb,
  Volume2,
  BatteryCharging,
  Wifi,
  Tv,
  Camera,
  Keyboard,
  Flame
} from "lucide-react";
import ProductCard from "@/components/common/ProductCard";
import FilterSidebar, { FilterState } from "./FilterSidebar";
import { Product } from "@/types/product.types";
import { categories } from "@/data/categories";
import { API_BASE_URL } from "@/config/api";

interface ProductListViewProps {
  initialProducts: Product[];
  initialCategory?: string;
  initialCondition?: string;
  pageTitle: string;
  pageSubtitle: string;
}

// Category icon helper
const getCategoryIcon = (slug: string) => {
  switch (slug) {
    case "smartphones":
      return <Smartphone className="h-4 w-4" />;
    case "chargers-cables":
      return <Zap className="h-4 w-4" />;
    case "led-lights-bulbs":
      return <Lightbulb className="h-4 w-4" />;
    case "headphones":
      return <Headphones className="h-4 w-4" />;
    case "smart-watches":
      return <Watch className="h-4 w-4" />;
    case "speakers-soundbars":
      return <Volume2 className="h-4 w-4" />;
    case "computer-accessories":
      return <Laptop className="h-4 w-4" />;
    case "power-banks":
      return <BatteryCharging className="h-4 w-4" />;
    case "wifi-routers":
      return <Wifi className="h-4 w-4" />;
    case "home-electronics":
      return <Tv className="h-4 w-4" />;
    case "cctv-cameras":
      return <Camera className="h-4 w-4" />;
    case "keyboard-mouse":
      return <Keyboard className="h-4 w-4" />;
    case "gaming-accessories":
      return <Gamepad2 className="h-4 w-4" />;
    default:
      return <Layers className="h-4 w-4" />;
  }
};

type ShopSection = "all" | "featured" | "bestsellers" | "trending" | "newarrivals" | "deals";

export default function ProductListView({
  initialProducts,
  initialCategory = "",
  initialCondition = "",
  pageTitle,
  pageSubtitle,
}: ProductListViewProps) {
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category") ?? initialCategory;
  const urlSearch = searchParams.get("q") ?? searchParams.get("search") ?? "";
  const urlCondition = searchParams.get("condition") ?? initialCondition;
  const urlBrand = searchParams.get("brand") ?? "";
  const urlDeals = searchParams.get("deals") === "true";

  const [activeSection, setActiveSection] = useState<ShopSection>(
    urlDeals ? "deals" : "all"
  );

  const [filters, setFilters] = useState<FilterState>({
    searchQuery: urlSearch,
    category: urlCategory,
    brand: urlBrand,
    condition: urlCondition,
    minPrice: 0,
    maxPrice: 150000,
    minRating: 0,
    sortBy: urlDeals ? "discount" : "featured",
    inStockOnly: false,
  });

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [productList, setProductList] = useState<Product[]>(initialProducts);
  const [visibleCount, setVisibleCount] = useState<number>(12);

  // Sync live products from MongoDB Atlas API
  useEffect(() => {
    let isMounted = true;
    async function loadLiveProducts() {
      try {
        const queryParams = new URLSearchParams();
        if (initialCondition) queryParams.set("productType", initialCondition);
        if (initialCategory && initialCategory !== "all") queryParams.set("category", initialCategory);
        queryParams.set("limit", "100");

        const res = await fetch(`${API_BASE_URL}/api/products?${queryParams.toString()}`);
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.success && Array.isArray(json.data) && json.data.length > 0) {
            setProductList(json.data);
          }
        }
      } catch {
        // Keep initial products on network error
      }
    }
    loadLiveProducts();
    return () => {
      isMounted = false;
    };
  }, [initialCategory, initialCondition]);

  // Extract all unique brands
  const availableBrands = useMemo(() => {
    const brandsSet = new Set<string>();
    productList.forEach((p) => {
      if (p.brand) brandsSet.add(p.brand);
    });
    return Array.from(brandsSet).sort();
  }, [productList]);

  // Top trending electronics from database
  const trendingProducts = useMemo(() => {
    return productList
      .filter((p) => p.isFeatured || p.rating >= 4.8)
      .slice(0, 4);
  }, [productList]);

  // Section Counts
  const sectionCounts = useMemo(() => {
    return {
      all: productList.length,
      featured: productList.filter((p) => p.isFeatured).length,
      bestsellers: productList.filter((p) => (p.reviewCount || 0) >= 200 || p.rating >= 4.8).length,
      trending: productList.filter((p) => p.isFeatured || p.rating >= 4.8).length,
      newarrivals: productList.filter((p) => p.isNewArrival || (p.productType === "new" && (p.discount || 0) <= 20)).length,
      deals: productList.filter((p) => (p.discount || 0) >= 20 || (p.originalPrice > p.price * 1.2)).length,
    };
  }, [productList]);

  // Filter & Search Logic
  const filteredProducts = useMemo(() => {
    return productList.filter((product) => {
      // 0. Active Shop Section Filter
      if (activeSection === "featured" && !product.isFeatured) return false;
      if (activeSection === "bestsellers" && ((product.reviewCount || 0) < 200 && product.rating < 4.8)) return false;
      if (activeSection === "trending" && (!product.isFeatured && product.rating < 4.8)) return false;
      if (activeSection === "newarrivals" && (!product.isNewArrival && !(product.productType === "new" && (product.discount || 0) <= 20))) return false;
      if (activeSection === "deals" && !((product.discount || 0) >= 20 || product.originalPrice > product.price * 1.2)) return false;

      // 1. Search Query
      if (filters.searchQuery.trim()) {
        const query = filters.searchQuery.toLowerCase();
        const matchesName = product.name.toLowerCase().includes(query);
        const matchesBrand = product.brand.toLowerCase().includes(query);
        const matchesCategory = product.category.toLowerCase().includes(query);
        if (!matchesName && !matchesBrand && !matchesCategory) return false;
      }

      // 2. Category
      if (filters.category && product.category !== filters.category) {
        return false;
      }

      // 3. Brand
      if (filters.brand && product.brand.toLowerCase() !== filters.brand.toLowerCase()) {
        return false;
      }

      // 4. Condition
      if (filters.condition) {
        if (filters.condition === "new" && product.productType !== "new") return false;
        if (filters.condition === "used" && product.productType !== "used") return false;
        if (
          filters.condition !== "new" &&
          filters.condition !== "used" &&
          product.condition !== filters.condition
        ) {
          return false;
        }
      }

      // 5. Price Range
      if (product.price > filters.maxPrice) {
        return false;
      }

      // 6. Rating
      if (filters.minRating > 0 && product.rating < filters.minRating) {
        return false;
      }

      // 7. In-Stock Only
      if (filters.inStockOnly && product.stock <= 0) {
        return false;
      }

      return true;
    });
  }, [productList, filters, activeSection]);

  // Sorting Logic
  const sortedProducts = useMemo(() => {
    const list = [...filteredProducts];
    switch (filters.sortBy) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "rating-desc":
        return list.sort((a, b) => b.rating - a.rating || (b.reviewCount || 0) - (a.reviewCount || 0));
      case "best-selling":
        return list.sort((a, b) => (b.reviewCount || 0) - (a.reviewCount || 0) || b.rating - a.rating);
      case "newest":
        return list.sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
      case "discount":
        return list.sort((a, b) => {
          const discA = a.originalPrice > a.price ? (a.originalPrice - a.price) / a.originalPrice : (a.discount || 0) / 100;
          const discB = b.originalPrice > b.price ? (b.originalPrice - b.price) / b.originalPrice : (b.discount || 0) / 100;
          return discB - discA;
        });
      default:
        // Featured default
        return list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.rating - a.rating);
    }
  }, [filteredProducts, filters.sortBy]);

  // Paginated visible slice
  const displayedProducts = useMemo(() => {
    return sortedProducts.slice(0, visibleCount);
  }, [sortedProducts, visibleCount]);

  const clearAllFilters = () => {
    setFilters({
      searchQuery: "",
      category: "",
      brand: "",
      condition: "",
      minPrice: 0,
      maxPrice: 150000,
      minRating: 0,
      sortBy: "featured",
      inStockOnly: false,
    });
    setActiveSection("all");
    setVisibleCount(12);
  };

  const hasActiveFilters = Boolean(
    filters.searchQuery ||
      filters.category ||
      filters.brand ||
      filters.condition ||
      filters.maxPrice < 150000 ||
      filters.minRating > 0 ||
      filters.inStockOnly ||
      activeSection !== "all"
  );

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* ================= 1. PREMIUM BLUE PROMOTIONAL HERO BANNER ================= */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] border border-slate-800 p-6 sm:p-8 lg:p-10 text-white shadow-xl">
        {/* Ambient Blue Glowing Meshes */}
        <div className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            {/* Top pill badge */}
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/15 border border-blue-400/30 px-3.5 py-1 text-xs font-extrabold uppercase tracking-widest text-sky-400 mb-3.5 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-blue-400" />
              <span>Premium Electronics Marketplace • Genuine Hardware</span>
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              {pageTitle || "ElectroMart Official Shop"}
            </h1>

            <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
              {pageSubtitle || "Explore over 90+ verified electronics products including flagship smartphones, noise-cancelling headphones, 4K smart TVs, mechanical keyboards, and fast GaN chargers."}
            </p>

            {/* Quick Promo Perks Row */}
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-200">
              <span className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <Truck className="h-3.5 w-3.5 text-sky-400" />
                <span>Free Express Shipping &gt; ₹999</span>
              </span>
              <span className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>100% Genuine with Warranty</span>
              </span>
              <span className="flex items-center gap-1.5 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                <span>7-Day Easy Returns</span>
              </span>
            </div>
          </div>

          {/* Right Promotional Coupon Card */}
          <div className="w-full lg:w-auto shrink-0 bg-[#162032]/90 border border-blue-500/30 rounded-2xl p-5 shadow-xl">
            <div className="flex items-center justify-between gap-4 mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-sky-400 bg-sky-400/10 border border-sky-400/25 px-2.5 py-0.5 rounded-md">
                SPECIAL SAVINGS
              </span>
              <span className="text-xs font-bold text-slate-400">Limited Promo</span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-white">UP TO 50% OFF</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">
              On select audio gear, smartphones & PC accessories
            </p>
            <div className="mt-3 flex items-center justify-between p-2 rounded-xl bg-slate-950/60 border border-dashed border-blue-400/50">
              <span className="text-xs font-mono font-bold text-sky-300">CODE: ELECTRO10</span>
              <span className="text-[10px] font-bold text-white bg-blue-600 px-2.5 py-0.5 rounded-md">
                Extra 10% OFF
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 2. SHOP PAGE SECTION SWITCHER ================= */}
      <div className="rounded-2xl bg-white border border-slate-200 p-2 shadow-xs">
        <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
          {[
            { id: "all", label: "All Products", count: sectionCounts.all, icon: Layers },
            { id: "featured", label: "Featured Products", count: sectionCounts.featured, icon: Star },
            { id: "bestsellers", label: "Best Sellers", count: sectionCounts.bestsellers, icon: Award },
            { id: "trending", label: "Trending Electronics", count: sectionCounts.trending, icon: Flame },
            { id: "newarrivals", label: "New Arrivals", count: sectionCounts.newarrivals, icon: Zap },
            { id: "deals", label: "Special Deals", count: sectionCounts.deals, icon: Percent },
          ].map((sec) => {
            const isSelected = activeSection === sec.id;
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setActiveSection(sec.id as ShopSection);
                  setVisibleCount(12);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-sm shadow-blue-600/25 scale-[1.02]"
                    : "bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-blue-600"
                }`}
              >
                <Icon className={`h-4 w-4 ${isSelected ? "text-white" : "text-slate-500"}`} />
                <span>{sec.label}</span>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-600"
                  }`}
                >
                  {sec.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 3. CATEGORY PILLS BAR ================= */}
      <div className="w-full overflow-x-auto pb-1 scrollbar-none">
        <div className="flex items-center gap-2 min-w-max">
          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, category: "" }));
              setVisibleCount(12);
            }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              !filters.category
                ? "bg-slate-900 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-blue-50/40"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>All Categories ({productList.length})</span>
          </button>

          {categories.map((cat) => {
            const isSelected = filters.category === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, category: isSelected ? "" : cat.slug }));
                  setVisibleCount(12);
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:border-blue-400 hover:bg-blue-50/40"
                }`}
              >
                {getCategoryIcon(cat.slug)}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 4. MAIN WORKSPACE: SIDEBAR + PRODUCTS LISTING ================= */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left: Filter Sidebar */}
        <FilterSidebar
          filters={filters}
          setFilters={setFilters}
          onClearFilters={clearAllFilters}
          availableBrands={availableBrands}
          isMobileOpen={mobileFilterOpen}
          onCloseMobile={() => setMobileFilterOpen(false)}
        />

        {/* Right: Controls Toolbar + Products Grid/List */}
        <div className="flex-1 flex flex-col gap-5 min-w-0">
          
          {/* Main Controls & Sorting Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 rounded-2xl bg-white border border-slate-200 p-4 shadow-xs">
            
            {/* Left Controls: Mobile Filter Button, Count, and Grid/List Switcher */}
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3.5 py-2 text-xs font-bold text-blue-700 lg:hidden cursor-pointer transition-colors"
              >
                <SlidersHorizontal className="h-4 w-4 text-blue-600" />
                <span>Filters</span>
                {hasActiveFilters && (
                  <span className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
                )}
              </button>

              <div className="flex items-center gap-2 text-xs text-slate-600 font-medium">
                <span>
                  Showing <strong className="text-slate-900 font-bold">{sortedProducts.length}</strong> products
                </span>
                {activeSection !== "all" && (
                  <span className="inline-block rounded-md bg-blue-100 text-blue-700 px-2 py-0.5 text-[10px] font-bold capitalize">
                    {activeSection}
                  </span>
                )}
              </div>

              {/* View Switcher: Grid vs List */}
              <div className="hidden sm:flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Grid View"
                  className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all cursor-pointer ${
                    viewMode === "grid"
                      ? "bg-white text-blue-600 shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="List View"
                  className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all cursor-pointer ${
                    viewMode === "list"
                      ? "bg-white text-blue-600 shadow-2xs font-bold"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Controls: Search Input + Sorting Dropdown */}
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              {/* Live Search Input */}
              <div className="relative w-full sm:w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={filters.searchQuery}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, searchQuery: e.target.value }));
                    setVisibleCount(12);
                  }}
                  placeholder="Search products..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-7 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none transition-all"
                />
                {filters.searchQuery && (
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Sorting Dropdown */}
              <div className="relative w-full sm:w-auto">
                <select
                  id="sort-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters((prev) => ({ ...prev, sortBy: e.target.value }))}
                  aria-label="Sort products by"
                  className="w-full sm:w-auto appearance-none rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-8 py-1.5 text-xs font-bold text-slate-800 focus:border-blue-600 focus:bg-white focus:outline-none cursor-pointer"
                >
                  <option value="featured">Featured First</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="best-selling">Best Selling</option>
                  <option value="rating-desc">Highest Rated</option>
                  <option value="newest">Newest First</option>
                  <option value="discount">Biggest Discount %</option>
                </select>
                <ArrowUpDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-500 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Active Filter Tags */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className="text-xs font-bold text-slate-500">Active Filters:</span>
              
              {activeSection !== "all" && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-bold text-blue-700 capitalize">
                  Section: {activeSection}
                  <button
                    type="button"
                    onClick={() => setActiveSection("all")}
                    className="cursor-pointer hover:text-blue-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {filters.searchQuery && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  Search: &ldquo;{filters.searchQuery}&rdquo;
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, searchQuery: "" }))}
                    className="cursor-pointer hover:text-blue-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {filters.category && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700 capitalize">
                  Category: {filters.category.replace(/-/g, " ")}
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, category: "" }))}
                    className="cursor-pointer hover:text-blue-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {filters.brand && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 border border-blue-200 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  Brand: {filters.brand}
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, brand: "" }))}
                    className="cursor-pointer hover:text-blue-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              {filters.inStockOnly && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  In Stock Only
                  <button
                    type="button"
                    onClick={() => setFilters((prev) => ({ ...prev, inStockOnly: false }))}
                    className="cursor-pointer hover:text-emerald-900"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}

              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-extrabold text-blue-600 hover:text-blue-800 hover:underline ml-1 cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* ================= PRODUCTS GRID / LIST ================= */}
          {displayedProducts.length > 0 ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5"
                  : "flex flex-col gap-4"
              }
            >
              {displayedProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  viewMode={viewMode}
                />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center flex flex-col items-center justify-center my-6 shadow-xs">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 mb-4">
                <PackageSearch className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">No Matching Electronics Found</h3>
              <p className="mt-1.5 text-xs text-slate-500 max-w-sm">
                We couldn&apos;t find any products matching your selected search query or filters. Try adjusting your parameters.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-6 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all cursor-pointer active:scale-95"
              >
                Reset All Filters
              </button>
            </div>
          )}

          {/* ================= PAGINATION / LOAD MORE ================= */}
          {sortedProducts.length > visibleCount && (
            <div className="mt-6 flex flex-col items-center justify-center gap-3 pt-6 border-t border-slate-200">
              <p className="text-xs text-slate-500 font-medium">
                Showing <strong className="text-slate-900 font-bold">{displayedProducts.length}</strong> of{" "}
                <strong className="text-slate-900 font-bold">{sortedProducts.length}</strong> products
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-xs font-extrabold shadow-md shadow-blue-600/20 transition-all cursor-pointer active:scale-95"
              >
                <span>Load More Products</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= 5. POPULAR BRANDS SHOWCASE SECTION ================= */}
      <div id="popular-brands" className="mt-4 pt-8 border-t border-slate-200 scroll-mt-28">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Award className="h-5 w-5 text-blue-600" />
              <span>Explore by Top Brand</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a brand to instantly filter through their authentic hardware
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          {["Apple", "Samsung", "Sony", "Logitech", "Anker", "boAt"].map((brandName) => {
            const count = productList.filter((p) => p.brand.toLowerCase() === brandName.toLowerCase()).length;
            const isSelected = filters.brand.toLowerCase() === brandName.toLowerCase();
            return (
              <button
                key={brandName}
                type="button"
                onClick={() => {
                  setFilters((prev) => ({
                    ...prev,
                    brand: isSelected ? "" : brandName,
                  }));
                  window.scrollTo({ top: 400, behavior: "smooth" });
                }}
                className={`flex flex-col items-center justify-center p-4 rounded-2xl border transition-all cursor-pointer text-center group ${
                  isSelected
                    ? "bg-blue-50 border-blue-600 shadow-md shadow-blue-600/10 scale-102"
                    : "bg-white border-slate-200 hover:border-blue-400 hover:bg-blue-50/30"
                }`}
              >
                <span className="text-sm font-black text-slate-900 group-hover:text-blue-600 transition-colors">
                  {brandName}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 mt-1">
                  {count > 0 ? `${count} Products` : "Verified Brand"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================= 6. TRENDING ELECTRONICS SHELF STRIP ================= */}
      {trendingProducts.length > 0 && (
        <div className="mt-6 pt-8 border-t border-slate-200">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-[10px] font-extrabold uppercase tracking-wider text-blue-700 mb-1">
                <TrendingUp className="h-3 w-3" />
                <span>Customer Top Picks</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Trending Electronics & Top Picks
              </h2>
            </div>
            <span className="text-xs font-bold text-blue-600">
              Verified 100% Genuine
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trendingProducts.map((product) => (
              <ProductCard key={`trending-${product.id}`} product={product} viewMode="grid" />
            ))}
          </div>
        </div>
      )}

      {/* ================= 7. REASSURANCE & TRUST STRIP ================= */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl bg-white border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-slate-900">Express Delivery</h4>
            <p className="text-[11px] text-slate-500">Free delivery on orders above ₹999</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-slate-900">Genuine Products</h4>
            <p className="text-[11px] text-slate-500">Brand warranty on all electronics</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-slate-900">7-Day Easy Return</h4>
            <p className="text-[11px] text-slate-500">Hassle-free replacement policy</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-extrabold text-slate-900">24/7 Tech Support</h4>
            <p className="text-[11px] text-slate-500">Toll-free 1800-258-3600</p>
          </div>
        </div>
      </div>
    </div>
  );
}