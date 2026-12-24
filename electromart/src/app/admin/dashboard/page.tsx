"use client";

import React, { useState, useEffect, useCallback } from "react";
import { 
  DollarSign, 
  ShoppingBag, 
  Package, 
  Users, 
  Sparkles,
  Database,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import StatCard from "@/components/admin/StatCard";
import SalesChart from "@/components/admin/SalesChart";
import CategoryBreakdown from "@/components/admin/CategoryBreakdown";
import RecentOrdersTable from "@/components/admin/RecentOrdersTable";
import { formatCurrency } from "@/utils/formatCurrency";
import { getAdminDashboardStats } from "@/services/adminService";
import { AdminStats, AdminOrder, MonthlySalesData, CategorySalesData } from "@/types/admin.types";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [monthlySales, setMonthlySales] = useState<MonthlySalesData[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<CategorySalesData[]>([]);
  const [recentOrders, setRecentOrders] = useState<AdminOrder[]>([]);
  const [isLiveFromDb, setIsLiveFromDb] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await getAdminDashboardStats();
      if (data.success && data.stats) {
        setStats(data.stats);
        setMonthlySales(Array.isArray(data.monthlySales) ? data.monthlySales : []);

        // Use actual category revenue and units sold returned by backend
        const rawCats = data.categoryBreakdown || data.categorySales;
        if (Array.isArray(rawCats)) {
          setCategoryBreakdown(
            rawCats.map((c) => ({
              category: c.category,
              slug: c.slug,
              salesCount: c.salesCount ?? 0,
              revenue: c.revenue ?? 0,
              percentage: c.percentage ?? 0,
              count: c.count ?? 0,
            }))
          );
        } else {
          setCategoryBreakdown([]);
        }

        setRecentOrders(Array.isArray(data.recentOrders) ? data.recentOrders : []);
        setIsLiveFromDb(true);
      } else {
        setIsLiveFromDb(false);
        setErrorMessage(data.message || "Failed to retrieve real-time dashboard analytics from server.");
      }
    } catch {
      setIsLiveFromDb(false);
      setErrorMessage("Network error: Could not reach backend server.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void fetchDashboardData();
    }, 0);
    return () => clearTimeout(timerId);
  }, [fetchDashboardData]);

  // Loading skeleton state - prevents mock data flash
  if (isLoading && !stats) {
    return (
      <div className="space-y-6 sm:space-y-8 animate-pulse">
        {/* Top Welcome Card Skeleton */}
        <div className="rounded-3xl bg-coffee-brown/90 p-6 sm:p-8 border border-coffee-light shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="h-5 w-36 bg-warm-ivory/20 rounded-full" />
            <div className="h-7 w-64 bg-warm-ivory/20 rounded-xl" />
            <div className="h-4 w-96 max-w-full bg-warm-ivory/10 rounded-lg" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-14 w-28 bg-coffee-dark/60 rounded-2xl" />
            <div className="h-14 w-28 bg-coffee-dark/60 rounded-2xl" />
          </div>
        </div>

        {/* KPI Cards Skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 rounded-3xl bg-white border border-natural-beige p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="h-3 w-24 bg-natural-beige/60 rounded-md" />
                <div className="h-10 w-10 bg-natural-beige/40 rounded-2xl" />
              </div>
              <div className="h-8 w-32 bg-natural-beige/70 rounded-lg" />
            </div>
          ))}
        </div>

        {/* Charts Grid Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 xl:col-span-8 h-80 rounded-3xl bg-white border border-natural-beige p-6" />
          <div className="lg:col-span-5 xl:col-span-4 h-80 rounded-3xl bg-white border border-natural-beige p-6" />
        </div>

        {/* Recent Orders Skeleton */}
        <div className="h-64 rounded-3xl bg-white border border-natural-beige p-6" />
      </div>
    );
  }

  // Error state - clear message with retry button
  if (errorMessage && !stats) {
    return (
      <div className="space-y-6 sm:space-y-8 animate-fadeIn">
        <div className="rounded-3xl bg-white border border-terracotta/30 p-8 sm:p-10 shadow-xs text-center max-w-2xl mx-auto">
          <div className="inline-flex p-4 rounded-3xl bg-terracotta/10 text-terracotta mb-4">
            <AlertCircle className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-extrabold text-coffee-brown">
            Unable to Load Dashboard Analytics
          </h2>
          <p className="mt-2 text-sm text-coffee-brown/70 max-w-md mx-auto">
            {errorMessage}
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={fetchDashboardData}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-olive-green text-pure-white font-bold text-sm hover:bg-olive-green/90 transition-colors shadow-sm cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              <span>Retry Connection</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-fadeIn">
      {/* Top Welcome Card */}
      <div className="rounded-3xl bg-coffee-brown text-warm-ivory p-6 sm:p-8 border border-coffee-light shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-green text-pure-white text-[10px] font-bold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Store Operations Portal</span>
            </div>
            {isLiveFromDb && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-sage-green/20 text-warm-ivory text-[10px] font-bold uppercase tracking-wider border border-sage-green/30">
                <Database className="h-3 w-3 text-sage-green" />
                <span>MongoDB Live Sync</span>
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-warm-ivory tracking-tight">
            Store Performance Overview
          </h2>
          <p className="mt-1 text-xs text-warm-ivory/80 max-w-lg">
            Monitor real-time sales, track order fulfillment, and inspect inventory across all electronics categories.
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={isLoading}
            title="Refresh analytics from MongoDB"
            className="p-2.5 rounded-2xl bg-coffee-dark border border-coffee-light text-warm-ivory hover:text-olive-green hover:bg-coffee-light/40 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
          </button>

          <div className="px-4 py-2.5 rounded-2xl bg-coffee-dark border border-coffee-light text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-warm-ivory/60 block">
              Avg Order Value
            </span>
            <span className="text-sm font-extrabold text-sage-green">
              {formatCurrency(stats.avgOrderValue)}
            </span>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-coffee-dark border border-coffee-light text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-warm-ivory/60 block">
              Conversion Rate
            </span>
            <span className="text-sm font-extrabold text-olive-green">
              {stats.conversionRate}%
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Gross Revenue"
          value={formatCurrency(stats.totalRevenue)}
          change={stats.revenueChange}
          icon={DollarSign}
          variant="olive"
        />
        <StatCard
          title="Total Processed Orders"
          value={stats.totalOrders.toLocaleString()}
          change={stats.ordersChange}
          icon={ShoppingBag}
          variant="sage"
        />
        <StatCard
          title="Catalog Inventory"
          value={`${stats.totalProducts} devices`}
          change={stats.productsChange}
          icon={Package}
          variant="terracotta"
        />
        <StatCard
          title="Registered Customers"
          value={stats.totalCustomers.toLocaleString()}
          change={stats.customersChange}
          icon={Users}
          variant="coffee"
        />
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sales Chart: 7 cols on lg, 8 cols on xl */}
        <div className="lg:col-span-7 xl:col-span-8">
          <SalesChart data={monthlySales} />
        </div>

        {/* Category Breakdown: 5 cols on lg, 4 cols on xl */}
        <div className="lg:col-span-5 xl:col-span-4">
          <CategoryBreakdown data={categoryBreakdown} />
        </div>
      </div>

      {/* Recent Orders Table */}
      <div>
        <RecentOrdersTable orders={recentOrders} />
      </div>
    </div>
  );
}
