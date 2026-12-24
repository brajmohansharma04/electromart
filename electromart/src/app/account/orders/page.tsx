"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, PackageSearch, X, ArrowLeft, RefreshCw, Database, Loader2, AlertCircle } from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import AccountNav from "@/components/account/AccountNav";
import OrderCard from "@/components/account/OrderCard";
import { getMyOrders, cancelOrder } from "@/services/orderService";
import { Order } from "@/types/order.types";
import { useToast } from "@/components/common/Toast";
import { useAuth } from "@/providers/AuthProvider";

export default function MyOrdersPage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [isLiveFromDb, setIsLiveFromDb] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const { showToast } = useToast();

  // Authentication Guard: Redirect to login if unauthenticated
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login?redirect=/account/orders");
    }
  }, [user, isAuthLoading, router]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    try {
      const res = await getMyOrders();
      if (res.success && Array.isArray(res.orders)) {
        setOrders(res.orders);
        setIsLiveFromDb(true);
        setLoadError(null);
      } else {
        setOrders([]);
        setIsLiveFromDb(false);
        if (res.message && !res.message.includes("network")) {
          setLoadError(res.message);
        }
      }
    } catch {
      setOrders([]);
      setIsLiveFromDb(false);
      setLoadError("Unable to connect to order server. Please check your connection.");
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const timerId = setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => clearTimeout(timerId);
  }, [user, loadOrders]);

  const handleManualRefresh = async () => {
    setIsLoading(true);
    await loadOrders();
  };

  const handleOrderCancelled = (orderNumber: string, updatedOrder?: Order) => {
    // Immediately update local state without requiring a page reload
    setOrders((prev) =>
      prev.map((o) =>
        o.orderNumber === orderNumber
          ? { ...o, status: "Cancelled", ...(updatedOrder || {}) }
          : o
      )
    );
    // Asynchronously synchronize with database
    loadOrders();
  };

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Status filter
      if (selectedStatus !== "All") {
        if (selectedStatus === "Shipped" && order.status !== "Shipped") return false;
        if (selectedStatus === "Delivered" && order.status !== "Delivered") return false;
        if (selectedStatus === "Processing" && order.status !== "Processing") return false;
        if (selectedStatus === "Cancelled" && order.status !== "Cancelled") return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesNumber = order.orderNumber.toLowerCase().includes(q);
        const matchesItems = order.items.some((item) => item.name.toLowerCase().includes(q));
        if (!matchesNumber && !matchesItems) return false;
      }

      return true;
    });
  }, [orders, selectedStatus, searchQuery]);

  // Loading or redirecting state
  if (isAuthLoading || !user) {
    return (
      <div className="py-20 flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-olive-green mb-3" />
        <p className="text-xs font-semibold text-coffee-brown/70">
          Loading your order history...
        </p>
      </div>
    );
  }

  return (
    <div className="py-6 sm:py-10">
      <Container>
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "My Account", href: "/account" },
              { label: "Order History" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Account Navigation Sidebar */}
          <div className="lg:col-span-4 xl:col-span-3">
            <AccountNav />
          </div>

          {/* Right Column: Orders Listing & Filters */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-6">
            {/* Top Header Card */}
            <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-7 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
                    My Orders
                  </h1>
                  {isLiveFromDb && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-olive-green/15 text-olive-green px-2.5 py-0.5 text-[11px] font-bold">
                      <Database className="h-3 w-3" />
                      <span>Live DB</span>
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-coffee-brown/70 mt-1">
                  Track delivery status, view invoices, and manage past electronics purchases.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Refresh Button */}
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  disabled={isLoading}
                  title="Refresh orders from database"
                  aria-label="Refresh orders"
                  className="rounded-xl border border-natural-beige bg-warm-ivory/50 p-2 text-coffee-brown/70 hover:text-olive-green hover:bg-natural-beige/40 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                </button>

                {/* Order Search Bar */}
                <div className="relative w-full md:max-w-xs">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by order ID or item..."
                    className="w-full rounded-xl border border-natural-beige bg-warm-ivory/40 pl-9.5 pr-8 py-2 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Filter Tabs Strip */}
            <div className="flex flex-wrap items-center gap-2">
              {["All", "Delivered", "Shipped", "Processing", "Cancelled"].map((status) => {
                const count =
                  status === "All"
                    ? orders.length
                    : orders.filter((o) => o.status === status).length;
                const isSelected = selectedStatus === status;

                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setSelectedStatus(status)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-olive-green text-pure-white shadow-xs"
                        : "bg-white border border-natural-beige text-coffee-brown hover:bg-natural-beige/40"
                    }`}
                  >
                    <span>{status === "Shipped" ? "In Transit" : status}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                        isSelected ? "bg-white/20 text-white" : "bg-natural-beige text-coffee-brown/80"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Orders List */}
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-3xl bg-white border border-natural-beige p-6 animate-pulse">
                    <div className="flex justify-between items-center mb-4">
                      <div className="h-4 w-36 bg-natural-beige/60 rounded" />
                      <div className="h-4 w-24 bg-natural-beige/40 rounded" />
                    </div>
                    <div className="flex gap-4 items-center">
                      <div className="h-16 w-16 bg-warm-ivory rounded-xl shrink-0" />
                      <div className="space-y-2 flex-1">
                        <div className="h-4 w-1/2 bg-natural-beige/50 rounded" />
                        <div className="h-3 w-1/4 bg-natural-beige/30 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : loadError ? (
              <div className="rounded-3xl bg-white border border-terracotta/30 p-10 text-center flex flex-col items-center justify-center my-4 shadow-xs">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta mb-4">
                  <AlertCircle className="h-7 w-7" />
                </div>
                <h3 className="text-lg font-bold text-coffee-brown">Unable to Load Orders</h3>
                <p className="mt-1.5 text-xs text-coffee-brown/70 max-w-sm">
                  {loadError}
                </p>
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  className="mt-5 rounded-xl bg-olive-green px-5 py-2.5 text-xs font-bold text-pure-white hover:bg-olive-dark transition-colors cursor-pointer"
                >
                  Try Again
                </button>
              </div>
            ) : filteredOrders.length > 0 ? (
              <div className="space-y-5">
                {filteredOrders.map((order) => (
                  <div key={order.id} className="relative">
                    <OrderCard
                      order={order}
                      onOrderCancelled={handleOrderCancelled}
                    />
                  </div>
                ))}
              </div>
            ) : orders.length === 0 ? (
              /* Requirement 5: Professional Empty State */
              <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center flex flex-col items-center justify-center my-4 shadow-xs">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-warm-ivory text-coffee-brown/50 mb-4">
                  <PackageSearch className="h-8 w-8 stroke-[1.5]" />
                </div>
                <h3 className="text-lg font-bold text-coffee-brown">No orders yet</h3>
                <p className="mt-1.5 text-xs text-coffee-brown/70 max-w-sm">
                  Your orders will appear here once you make your first purchase.
                </p>
                <Link
                  href="/products"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-olive-green px-5 py-2.5 text-xs font-bold text-pure-white hover:bg-olive-dark transition-colors cursor-pointer"
                >
                  <span>Continue Shopping</span>
                </Link>
              </div>
            ) : (
              /* Filter / Search yielded no results */
              <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center flex flex-col items-center justify-center my-4 shadow-xs">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-warm-ivory text-coffee-brown/50 mb-4">
                  <PackageSearch className="h-8 w-8 stroke-[1.5]" />
                </div>
                <h3 className="text-lg font-bold text-coffee-brown">No Matching Orders</h3>
                <p className="mt-1.5 text-xs text-coffee-brown/70 max-w-sm">
                  No orders match your filter criteria &ldquo;{searchQuery || selectedStatus}&rdquo;. Try clearing your search or status filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStatus("All");
                    setSearchQuery("");
                  }}
                  className="mt-5 rounded-xl bg-olive-green px-4 py-2 text-xs font-bold text-pure-white hover:bg-olive-dark transition-colors cursor-pointer"
                >
                  Reset Order Filters
                </button>
              </div>
            )}

            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-olive-green hover:underline"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Continue Shopping for Electronics</span>
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
