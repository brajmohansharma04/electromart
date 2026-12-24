"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { 
  Package, 
  Search, 
  Truck, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  MapPin, 
  ShieldCheck, 
  PhoneCall, 
  Calendar,
  Box,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  RefreshCw
} from "lucide-react";
import { formatCurrency } from "@/utils/formatCurrency";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import { API_BASE_URL } from "@/config/api";

interface TrackingEvent {
  status: string;
  title: string;
  description: string;
  location: string;
  timestamp: string;
}

interface TrackingData {
  orderNumber: string;
  orderStatus: string;
  createdAt: string;
  estimatedDelivery: string;
  carrier: string;
  trackingNumber: string;
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number;
  destination: {
    city?: string;
    state?: string;
    pinCode?: string;
  };
  items: Array<{
    name: string;
    slug: string;
    price: number;
    quantity: number;
    image: string;
  }>;
  events: TrackingEvent[];
}

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrderNumber = searchParams.get("orderNumber") || "";

  const [orderQuery, setOrderQuery] = useState(initialOrderNumber);
  const [emailOrPhone, setEmailOrPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [tracking, setTracking] = useState<TrackingData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchTracking = React.useCallback(async (orderId: string, extraContact?: string) => {
    if (!orderId.trim()) {
      setError("Please enter a valid Order Number.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let url = `${API_BASE_URL}/api/orders/${encodeURIComponent(orderId.trim())}/tracking`;
      if (extraContact) {
        if (extraContact.includes("@")) {
          url += `?email=${encodeURIComponent(extraContact.trim())}`;
        } else {
          url += `?phone=${encodeURIComponent(extraContact.trim())}`;
        }
      }

      const res = await fetch(url, { credentials: "include" });
      const data = await res.json();

      if (data.success && data.tracking) {
        setTracking(data.tracking);
      } else {
        setError(data.message || "Order not found. Please verify your order number.");
        setTracking(null);
      }
    } catch (err: unknown) {
      console.error("Tracking fetch error:", err);
      setError("Failed to connect to tracking server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialOrderNumber) {
      const timerId = setTimeout(() => {
        setOrderQuery(initialOrderNumber);
        void fetchTracking(initialOrderNumber);
      }, 0);
      return () => clearTimeout(timerId);
    }
  }, [initialOrderNumber, fetchTracking]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchTracking(orderQuery, emailOrPhone);
  };

  // 6 Stepper Milestones
  const steps = [
    { key: "Processing", label: "Order Placed", desc: "Received" },
    { key: "Confirmed", label: "Confirmed", desc: "Inspected" },
    { key: "Processing", label: "Packed", desc: "Sealed Box" },
    { key: "Shipped", label: "Shipped", desc: "In Transit" },
    { key: "Out for Delivery", label: "Out for Delivery", desc: "Near Destination" },
    { key: "Delivered", label: "Delivered", desc: "Completed" },
  ];

  const getStepProgressIndex = (status: string) => {
    switch (status?.toLowerCase()) {
      case "cancelled":
        return -1;
      case "delivered":
        return 5;
      case "out for delivery":
        return 4;
      case "shipped":
        return 3;
      case "confirmed":
        return 1;
      case "processing":
      default:
        return 0;
    }
  };

  const currentStepIdx = tracking ? getStepProgressIndex(tracking.orderStatus) : 0;
  const isCancelled = tracking?.orderStatus?.toLowerCase() === "cancelled";

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Top Banner */}
      <div className="bg-slate-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-semibold mb-4 border border-blue-500/30">
            <Truck className="h-3.5 w-3.5 text-blue-400" />
            <span>Real-Time Express Logistics</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Live Order Tracking
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-300 max-w-xl mx-auto">
            Track your electronics package across every hub, warehouse dispatch, and courier transit point.
          </p>

          {/* Search Card */}
          <form
            onSubmit={handleSearch}
            className="mt-8 bg-white/10 backdrop-blur-md p-3 sm:p-4 rounded-3xl border border-white/20 shadow-2xl max-w-2xl mx-auto flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Package className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                type="text"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder="Enter Order Number (e.g. EM-20261126-1001)"
                className="w-full bg-white text-slate-900 pl-11 pr-4 py-3 rounded-2xl text-xs sm:text-sm font-medium placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/30 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Tracking...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Track Package</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "My Orders", href: "/account/orders" },
            { label: "Live Tracking", href: "/track-order" },
          ]}
        />

        {/* Error message */}
        {error && (
          <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Tracking Details View */}
        {tracking && (
          <div className="mt-8 space-y-6">
            {/* 1. Header Card with Status & Carrier */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                      #{tracking.orderNumber}
                    </h2>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        isCancelled
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : tracking.orderStatus === "Delivered"
                          ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                          : "bg-blue-100 text-blue-700 border border-blue-200"
                      }`}
                    >
                      {tracking.orderStatus}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Placed on {new Date(tracking.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl p-3">
                  <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div className="text-left text-xs">
                    <p className="font-bold text-slate-900">{tracking.carrier}</p>
                    <p className="text-slate-500 font-mono">AWB: {tracking.trackingNumber}</p>
                  </div>
                </div>
              </div>

              {/* Delivery ETA banner */}
              {!isCancelled && (
                <div className="mt-6 p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm text-blue-900 font-medium">
                    <Calendar className="h-4 w-4 text-blue-600" />
                    <span>Estimated Delivery:</span>
                    <strong className="font-bold text-blue-700">
                      {tracking.estimatedDelivery || "2–3 Business Days"}
                    </strong>
                  </div>
                  {tracking.destination?.city && (
                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span>Delivering to {tracking.destination.city}, {tracking.destination.state} ({tracking.destination.pinCode})</span>
                    </div>
                  )}
                </div>
              )}

              {/* 2. Visual 6-Step Timeline Stepper */}
              {!isCancelled ? (
                <div className="mt-8 pt-4">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-6">
                    Delivery Progression
                  </h3>
                  <div className="relative">
                    {/* Connecting progress line */}
                    <div className="absolute top-5 left-6 right-6 h-1 bg-slate-200 -z-0 hidden md:block">
                      <div
                        className="h-full bg-blue-600 transition-all duration-500"
                        style={{ width: `${(Math.max(0, currentStepIdx) / (steps.length - 1)) * 100}%` }}
                      />
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                      {steps.map((step, idx) => {
                        const isDone = idx <= currentStepIdx;
                        const isCurrent = idx === currentStepIdx;
                        return (
                          <div key={idx} className="flex flex-col items-center text-center relative z-10">
                            <div
                              className={`h-10 w-10 rounded-2xl flex items-center justify-center font-bold text-xs transition-all duration-300 ${
                                isDone
                                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/30 ring-4 ring-blue-100"
                                  : "bg-slate-100 text-slate-400 border border-slate-200"
                              }`}
                            >
                              {isDone ? (
                                <CheckCircle2 className="h-5 w-5" />
                              ) : (
                                <span>{idx + 1}</span>
                              )}
                            </div>
                            <span className={`mt-2 text-xs font-bold ${isCurrent ? "text-blue-600" : isDone ? "text-slate-900" : "text-slate-400"}`}>
                              {step.label}
                            </span>
                            <span className="text-[10px] text-slate-400 mt-0.5">
                              {step.desc}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <p className="font-bold">This order has been cancelled.</p>
                  <p className="text-rose-600 mt-1">
                    Shipment processing was aborted and payment refund/inventory restoration was completed.
                  </p>
                </div>
              )}
            </div>

            {/* 3. Detailed Logistics Events Log */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-6 flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600" />
                <span>Logistics Checkpoints & Activity Log</span>
              </h3>

              <div className="relative pl-6 border-l-2 border-blue-200 space-y-6">
                {tracking.events.map((ev, index) => {
                  const isLatest = index === tracking.events.length - 1;
                  return (
                    <div key={index} className="relative group">
                      {/* Event Dot */}
                      <div
                        className={`absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-white transition-all ${
                          isLatest
                            ? "bg-blue-600 ring-4 ring-blue-100 animate-pulse"
                            : "bg-slate-400"
                        }`}
                      />

                      <div className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200/70">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                            {ev.title}
                          </h4>
                          <span className="text-[11px] text-slate-500 font-mono">
                            {new Date(ev.timestamp).toLocaleString("en-IN", {
                              day: "numeric",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {ev.description && (
                          <p className="text-xs text-slate-600 mt-1">{ev.description}</p>
                        )}
                        {ev.location && (
                          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-blue-600 font-medium">
                            <MapPin className="h-3 w-3 text-blue-500" />
                            <span>{ev.location}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Items in this package */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm">
              <h3 className="text-sm font-extrabold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Box className="h-4 w-4 text-blue-600" />
                <span>Package Contents ({tracking.items.length} items)</span>
              </h3>

              <div className="divide-y divide-slate-100">
                {tracking.items.map((item, idx) => (
                  <div key={idx} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="relative w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                        {item.image ? (
                          <Image
                            src={item.image}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                            IMG
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Qty: {item.quantity} × {formatCurrency(item.price)}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900 shrink-0">
                      {formatCurrency(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200 flex justify-between items-center text-xs sm:text-sm font-extrabold text-slate-900">
                <span>Total Package Value:</span>
                <span className="text-blue-600">{formatCurrency(tracking.totalAmount)}</span>
              </div>
            </div>

            {/* 5. Support Assistance Card */}
            <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-3xl p-6 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-white/10 flex items-center justify-center text-blue-300 shrink-0">
                  <PhoneCall className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Need delivery assistance?</h4>
                  <p className="text-xs text-blue-200">
                    Our 24/7 priority courier liaison desk is ready to assist you.
                  </p>
                </div>
              </div>
              <a
                href="tel:18002583600"
                className="px-5 py-2.5 rounded-xl bg-white text-blue-900 font-bold text-xs hover:bg-blue-50 transition-colors shadow-sm"
              >
                Call Delivery Helpline
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-600" />
        </div>
      }
    >
      <TrackOrderContent />
    </Suspense>
  );
}
