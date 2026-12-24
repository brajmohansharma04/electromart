"use client";

import React, { useState, useEffect, useCallback } from "react";
import { 
  Mail, 
  Users, 
  Send, 
  History, 
  Download, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Eye, 
  Sparkles, 
  Tag, 
  TrendingUp, 
  ChevronLeft, 
  ChevronRight,
  UserX,
  UserCheck,
  RefreshCw,
  ExternalLink,
  ShieldCheck
} from "lucide-react";
import { API_BASE_URL } from "@/config/api";
import { useToast } from "@/components/common/Toast";

interface SubscriberItem {
  id: string;
  email: string;
  status: "active" | "unsubscribed";
  subscriptionConsent: boolean;
  subscribedAt: string;
  unsubscribedAt: string | null;
  source: string;
  unsubscribeToken: string;
}

interface CampaignItem {
  id: string;
  name: string;
  subject: string;
  heading: string;
  message: string;
  imageUrl?: string;
  productName?: string;
  productPrice?: number;
  productDiscount?: number;
  productDescription?: string;
  ctaText?: string;
  ctaUrl?: string;
  status: "draft" | "sending" | "completed" | "failed";
  recipientsCount: number;
  successCount: number;
  failureCount: number;
  sentAt?: string | null;
  testSentAt?: string | null;
  testEmail?: string | null;
  createdAt: string;
}

export default function AdminNewsletterView() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<"subscribers" | "builder" | "history">("subscribers");

  // Subscribers state
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, unsubscribed: 0 });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "unsubscribed">("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoadingSubscribers, setIsLoadingSubscribers] = useState(false);

  // Campaigns state
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [isLoadingCampaigns, setIsLoadingCampaigns] = useState(false);

  // Campaign Builder Form
  const [form, setForm] = useState({
    name: "Winter Electronics Mega Sale",
    subject: "🔥 Exclusive Deal: Up to 35% Off Premium Flagships & Audio!",
    heading: "Season's Exclusive Tech Offers Just for You!",
    message: "Discover our latest arrivals and verified pre-owned flagships. For a limited time, use exclusive coupon codes at checkout to unlock guaranteed savings and complimentary express delivery.",
    imageUrl: "https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&w=800&q=80",
    productName: "Sony WH-1000XM5 Wireless Headphones",
    productPrice: 24990,
    productDiscount: 28,
    productDescription: "Industry-leading noise cancellation with Auto NC Optimizer, 30-hour battery life, and ultra-comfortable lightweight design.",
    ctaText: "Shop Deal Now",
    ctaUrl: "/products",
  });

  const [testEmail, setTestEmail] = useState("");
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [isBroadcasting, setIsBroadcasting] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [selectedCampaignDetails, setSelectedCampaignDetails] = useState<CampaignItem | null>(null);

  // Fetch Subscribers
  const fetchSubscribers = useCallback(async () => {
    setIsLoadingSubscribers(true);
    try {
      const q = new URLSearchParams();
      if (search) q.set("search", search);
      if (statusFilter !== "all") q.set("status", statusFilter);
      q.set("page", String(page));
      q.set("limit", "15");

      const res = await fetch(`${API_BASE_URL}/api/admin/newsletter/subscribers?${q.toString()}`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setSubscribers(data.subscribers || []);
          if (data.stats) setStats(data.stats);
          if (data.pagination) setTotalPages(data.pagination.totalPages || 1);
        }
      }
    } catch {
      showToast("Error", "Failed to load subscribers.", "warning");
    } finally {
      setIsLoadingSubscribers(false);
    }
  }, [search, statusFilter, page, showToast]);

  // Fetch Campaigns
  const fetchCampaigns = useCallback(async () => {
    setIsLoadingCampaigns(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/newsletter/campaigns`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setCampaigns(data.campaigns || []);
        }
      }
    } catch {
      showToast("Error", "Failed to load email campaigns.", "warning");
    } finally {
      setIsLoadingCampaigns(false);
    }
  }, [showToast]);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void fetchSubscribers();
    }, 0);
    return () => clearTimeout(timerId);
  }, [fetchSubscribers]);

  useEffect(() => {
    if (activeTab !== "history") return;
    const timerId = setTimeout(() => {
      void fetchCampaigns();
    }, 0);
    return () => clearTimeout(timerId);
  }, [activeTab, fetchCampaigns]);

  // Toggle subscriber status
  const handleToggleStatus = async (id: string, currentStatus: "active" | "unsubscribed") => {
    const nextStatus = currentStatus === "active" ? "unsubscribed" : "active";
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/newsletter/subscribers/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Subscriber Updated", data.message, "success");
        fetchSubscribers();
      } else {
        showToast("Error", data.message || "Failed to update subscriber.", "warning");
      }
    } catch {
      showToast("Error", "Connection error updating subscriber.", "warning");
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    window.open(`${API_BASE_URL}/api/admin/newsletter/subscribers/export`, "_blank");
  };

  // Send Test Email
  const handleSendTestEmail = async () => {
    if (!testEmail || !testEmail.includes("@")) {
      showToast("Invalid Email", "Please enter a valid test recipient email address.", "warning");
      return;
    }

    setIsSendingTest(true);
    try {
      // First ensure campaign is created/saved as draft
      const createRes = await fetch(`${API_BASE_URL}/api/admin/newsletter/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.success) {
        showToast("Notice", createData.message || "Failed to prepare campaign draft.", "warning");
        setIsSendingTest(false);
        return;
      }

      const campaignId = createData.campaign.id;

      // Dispatch test email
      const testRes = await fetch(`${API_BASE_URL}/api/admin/newsletter/campaigns/${campaignId}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ testEmail: testEmail.trim() }),
      });
      const testData = await testRes.json();

      if (testRes.ok && testData.success) {
        showToast("Test Dispatched!", `Preview email sent to ${testEmail}. Please check your inbox.`, "success");
        fetchCampaigns();
      } else {
        showToast("Test Delivery Failed", testData.message || "SMTP delivery error.", "warning");
      }
    } catch {
      showToast("Error", "Connection error sending test email.", "warning");
    } finally {
      setIsSendingTest(false);
    }
  };

  // Broadcast to all active subscribers
  const handleBroadcastCampaign = async () => {
    setShowConfirmModal(false);
    setIsBroadcasting(true);

    try {
      // 1. Create campaign draft
      const createRes = await fetch(`${API_BASE_URL}/api/admin/newsletter/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });
      const createData = await createRes.json();
      if (!createRes.ok || !createData.success) {
        showToast("Notice", createData.message || "Could not initialize campaign.", "warning");
        setIsBroadcasting(false);
        return;
      }

      const campaignId = createData.campaign.id;

      // 2. Broadcast
      const sendRes = await fetch(`${API_BASE_URL}/api/admin/newsletter/campaigns/${campaignId}/send`, {
        method: "POST",
        credentials: "include",
      });
      const sendData = await sendRes.json();

      if (sendRes.ok && sendData.success) {
        showToast("Campaign Broadcasted!", sendData.message, "success");
        setActiveTab("history");
        fetchCampaigns();
      } else {
        showToast("Broadcast Failed", sendData.message || "Error broadcasting campaign.", "warning");
      }
    } catch {
      showToast("Error", "Connection error while broadcasting.", "warning");
    } finally {
      setIsBroadcasting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Metric Cards Banner */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl bg-white border border-natural-beige p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-coffee-brown/60 uppercase tracking-wider">
                Total Subscribers
              </p>
              <h3 className="text-2xl font-extrabold text-coffee-brown mt-1">
                {stats.total.toLocaleString()}
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-ivory text-olive-green">
              <Users className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-natural-beige p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-coffee-brown/60 uppercase tracking-wider">
                Active & Consenting
              </p>
              <h3 className="text-2xl font-extrabold text-olive-green mt-1">
                {stats.active.toLocaleString()}
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-natural-beige p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-coffee-brown/60 uppercase tracking-wider">
                Unsubscribed
              </p>
              <h3 className="text-2xl font-extrabold text-terracotta mt-1">
                {stats.unsubscribed.toLocaleString()}
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <UserX className="h-6 w-6" />
            </div>
          </div>
        </div>

        <div className="rounded-3xl bg-white border border-natural-beige p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-coffee-brown/60 uppercase tracking-wider">
                Campaigns Sent
              </p>
              <h3 className="text-2xl font-extrabold text-coffee-brown mt-1">
                {campaigns.filter((c) => c.status === "completed").length}
              </h3>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-ivory text-amber-600">
              <Send className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-natural-beige pb-3">
        <div className="inline-flex rounded-2xl bg-warm-ivory/60 p-1.5 border border-natural-beige">
          <button
            onClick={() => setActiveTab("subscribers")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "subscribers"
                ? "bg-white text-coffee-brown shadow-sm"
                : "text-coffee-brown/70 hover:text-coffee-brown"
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Subscribers ({stats.total})</span>
          </button>

          <button
            onClick={() => setActiveTab("builder")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "builder"
                ? "bg-white text-coffee-brown shadow-sm"
                : "text-coffee-brown/70 hover:text-coffee-brown"
            }`}
          >
            <Sparkles className="h-4 w-4 text-amber-500" />
            <span>Email Campaign Builder</span>
          </button>

          <button
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
              activeTab === "history"
                ? "bg-white text-coffee-brown shadow-sm"
                : "text-coffee-brown/70 hover:text-coffee-brown"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Campaign History</span>
          </button>
        </div>

        {activeTab === "subscribers" && (
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 rounded-xl bg-white border border-natural-beige hover:bg-warm-ivory/60 px-4 py-2.5 text-xs font-bold text-coffee-brown shadow-xs transition-all cursor-pointer"
          >
            <Download className="h-4 w-4 text-olive-green" />
            <span>Export CSV</span>
          </button>
        )}
      </div>

      {/* =========================================================================
          TAB 1: SUBSCRIBERS LIST
         ========================================================================= */}
      {activeTab === "subscribers" && (
        <div className="rounded-3xl bg-white border border-natural-beige shadow-sm overflow-hidden">
          {/* Filter Bar */}
          <div className="p-4 sm:p-5 border-b border-natural-beige flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by Gmail address..."
                className="w-full rounded-xl border border-natural-beige bg-warm-ivory/30 pl-10 pr-4 py-2 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {(["all", "active", "unsubscribed"] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => {
                    setStatusFilter(st);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition-all cursor-pointer ${
                    statusFilter === st
                      ? "bg-olive-green text-pure-white"
                      : "bg-warm-ivory/60 text-coffee-brown/70 hover:bg-warm-ivory"
                  }`}
                >
                  {st}
                </button>
              ))}

              <button
                onClick={fetchSubscribers}
                title="Refresh"
                className="p-2 rounded-xl border border-natural-beige text-coffee-brown/60 hover:text-coffee-brown hover:bg-warm-ivory/50 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingSubscribers ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-coffee-brown">
              <thead className="bg-warm-ivory/50 text-[11px] font-bold uppercase tracking-wider text-coffee-brown/70 border-b border-natural-beige">
                <tr>
                  <th className="px-5 py-3.5">Subscriber Email</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Subscribed Date</th>
                  <th className="px-5 py-3.5">Source</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-natural-beige/60">
                {isLoadingSubscribers ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-coffee-brown/60">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-olive-green mb-2" />
                      <span>Loading subscriber records...</span>
                    </td>
                  </tr>
                ) : subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-coffee-brown/60">
                      <Users className="h-8 w-8 mx-auto text-coffee-brown/30 mb-2" />
                      <p className="font-bold">No subscribers found.</p>
                      <p className="text-[11px] mt-0.5">Use the footer form on the storefront to subscribe your first test user.</p>
                    </td>
                  </tr>
                ) : (
                  subscribers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-warm-ivory/20 transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-coffee-brown">
                        {sub.email}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            sub.status === "active"
                              ? "bg-olive-green/10 text-olive-green border border-olive-green/20"
                              : "bg-terracotta/10 text-terracotta border border-terracotta/20"
                          }`}
                        >
                          {sub.status === "active" ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <UserX className="h-3 w-3" />
                          )}
                          <span>{sub.status}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-coffee-brown/70">
                        {new Date(sub.subscribedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-3.5 capitalize text-coffee-brown/60">
                        {sub.source}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {sub.status === "active" ? (
                          <button
                            onClick={() => handleToggleStatus(sub.id, "active")}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-terracotta hover:underline cursor-pointer"
                          >
                            <UserX className="h-3.5 w-3.5" />
                            <span>Unsubscribe</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => handleToggleStatus(sub.id, "unsubscribed")}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-olive-green hover:underline cursor-pointer"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>Reactivate</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-natural-beige flex items-center justify-between text-xs text-coffee-brown/70">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="p-1.5 rounded-lg border border-natural-beige disabled:opacity-40 hover:bg-warm-ivory"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded-lg border border-natural-beige disabled:opacity-40 hover:bg-warm-ivory"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: CAMPAIGN BUILDER
         ========================================================================= */}
      {activeTab === "builder" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Builder Form */}
          <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-coffee-brown flex items-center gap-2 border-b border-natural-beige pb-3">
              <Sparkles className="h-4 w-4 text-olive-green" />
              <span>Compose Campaign & Promotional Offers</span>
            </h3>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-coffee-brown mb-1">Internal Campaign Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  placeholder="e.g. Black Friday Special"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">Email Subject Line *</label>
                <input
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  placeholder="e.g. 🔥 Flash Sale: Save 30% on flagship headphones today!"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">Main Heading in Email *</label>
                <input
                  type="text"
                  value={form.heading}
                  onChange={(e) => setForm({ ...form, heading: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  placeholder="e.g. Exclusive Deals on Certified Electronics"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">Campaign Message Content *</label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  placeholder="Write your email body..."
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-coffee-brown mb-1">Promotional Banner Image URL (Optional)</label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  placeholder="https://images.unsplash.com/..."
                />
              </div>

              {/* Product Spotlight Box */}
              <div className="rounded-2xl bg-warm-ivory/40 border border-natural-beige p-3.5 space-y-3">
                <span className="text-[11px] font-bold text-olive-green uppercase tracking-wider block">
                  Product Spotlight (Optional)
                </span>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-coffee-brown/80 mb-1">Product Name</label>
                    <input
                      type="text"
                      value={form.productName}
                      onChange={(e) => setForm({ ...form, productName: e.target.value })}
                      placeholder="e.g. Apple AirPods Pro"
                      className="w-full rounded-lg border border-natural-beige bg-white px-3 py-1.5 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-coffee-brown/80 mb-1">Selling Price (₹)</label>
                    <input
                      type="number"
                      value={form.productPrice || ""}
                      onChange={(e) => setForm({ ...form, productPrice: Number(e.target.value) || 0 })}
                      placeholder="18999"
                      className="w-full rounded-lg border border-natural-beige bg-white px-3 py-1.5 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block font-semibold text-coffee-brown/80 mb-1">Discount %</label>
                    <input
                      type="number"
                      value={form.productDiscount || ""}
                      onChange={(e) => setForm({ ...form, productDiscount: Number(e.target.value) || 0 })}
                      placeholder="20"
                      className="w-full rounded-lg border border-natural-beige bg-white px-3 py-1.5 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-coffee-brown/80 mb-1">CTA Button Text</label>
                    <input
                      type="text"
                      value={form.ctaText}
                      onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                      placeholder="Shop Deal Now"
                      className="w-full rounded-lg border border-natural-beige bg-white px-3 py-1.5 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-coffee-brown/80 mb-1">Short Description</label>
                  <input
                    type="text"
                    value={form.productDescription}
                    onChange={(e) => setForm({ ...form, productDescription: e.target.value })}
                    placeholder="Brief highlights..."
                    className="w-full rounded-lg border border-natural-beige bg-white px-3 py-1.5 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                </div>
              </div>

              {/* Action Bar: Test Email & Broadcast */}
              <div className="pt-3 border-t border-natural-beige space-y-3">
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="Send preview test to email..."
                    className="flex-1 rounded-xl border border-natural-beige px-3.5 py-2 text-xs text-coffee-brown focus:border-olive-green focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSendTestEmail}
                    disabled={isSendingTest || !testEmail}
                    className="rounded-xl bg-warm-ivory hover:bg-natural-beige/60 text-coffee-brown px-3.5 py-2 font-bold text-xs border border-natural-beige transition-all disabled:opacity-50 cursor-pointer shrink-0"
                  >
                    {isSendingTest ? "Sending..." : "Send Test Email"}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  disabled={isBroadcasting || stats.active === 0}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3 px-4 font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>Broadcast Campaign to {stats.active} Active Subscribers</span>
                </button>
              </div>
            </div>
          </div>

          {/* Live Email Preview Box */}
          <div className="rounded-3xl bg-warm-ivory/50 border border-natural-beige p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-natural-beige pb-3 mb-4">
              <span className="text-xs font-bold text-coffee-brown uppercase tracking-wider flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-olive-green" />
                <span>Live Email Preview</span>
              </span>
              <span className="text-[11px] text-coffee-brown/60">Simulated Email Client</span>
            </div>

            {/* Email Container Mockup */}
            <div className="bg-white rounded-2xl border border-natural-beige shadow-xs overflow-hidden max-w-sm mx-auto text-xs">
              {/* Header */}
              <div className="bg-coffee-brown p-4 text-center">
                <span className="text-lg font-bold text-warm-ivory tracking-tight">
                  Electro<span className="text-sage-green">Mart</span>
                </span>
              </div>

              {/* Email Content */}
              <div className="p-5 space-y-3.5 text-coffee-brown">
                <h4 className="text-base font-extrabold text-center text-coffee-brown leading-snug">
                  {form.heading || "Special Announcement"}
                </h4>

                {form.imageUrl && (
                  <div className="rounded-xl overflow-hidden my-2 max-h-40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={form.imageUrl} alt="Banner" className="w-full object-cover" />
                  </div>
                )}

                <p className="text-[12px] text-coffee-brown/80 leading-relaxed whitespace-pre-wrap">
                  {form.message}
                </p>

                {form.productName && (
                  <div className="rounded-xl bg-warm-ivory/40 border border-natural-beige/80 p-3.5 my-2">
                    <div className="flex justify-between items-center mb-1">
                      <strong className="text-[13px]">{form.productName}</strong>
                      {form.productDiscount > 0 && (
                        <span className="bg-terracotta text-white px-2 py-0.5 rounded text-[10px] font-bold">
                          {form.productDiscount}% OFF
                        </span>
                      )}
                    </div>
                    {form.productDescription && (
                      <p className="text-[11px] text-coffee-brown/70 mb-2 leading-tight">
                        {form.productDescription}
                      </p>
                    )}
                    {form.productPrice > 0 && (
                      <div className="text-sm font-extrabold text-olive-green">
                        ₹{form.productPrice.toLocaleString("en-IN")}
                      </div>
                    )}
                  </div>
                )}

                <div className="text-center pt-2">
                  <span className="inline-block bg-olive-green text-pure-white px-6 py-2.5 rounded-lg font-bold text-xs shadow-xs">
                    {form.ctaText || "Shop Exclusive Deals"} →
                  </span>
                </div>

                <div className="border-t border-natural-beige/60 pt-3 text-center text-[10px] text-coffee-brown/50 leading-tight">
                  You received this email because you subscribed to ElectroMart.<br />
                  <span className="text-olive-green underline">Unsubscribe here</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: CAMPAIGN HISTORY
         ========================================================================= */}
      {activeTab === "history" && (
        <div className="rounded-3xl bg-white border border-natural-beige shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-natural-beige flex items-center justify-between">
            <div>
              <h3 className="font-bold text-coffee-brown">Broadcasted Campaigns & Reports</h3>
              <p className="text-xs text-coffee-brown/60 mt-0.5">Track delivery metrics, recipient counts and past performance.</p>
            </div>
            <button
              onClick={fetchCampaigns}
              className="p-2 rounded-xl border border-natural-beige hover:bg-warm-ivory text-coffee-brown/70 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${isLoadingCampaigns ? "animate-spin" : ""}`} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-coffee-brown">
              <thead className="bg-warm-ivory/50 text-[11px] font-bold uppercase tracking-wider text-coffee-brown/70 border-b border-natural-beige">
                <tr>
                  <th className="px-5 py-3.5">Campaign Name</th>
                  <th className="px-5 py-3.5">Subject</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Recipients</th>
                  <th className="px-5 py-3.5">Delivered</th>
                  <th className="px-5 py-3.5">Date Sent</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-natural-beige/60">
                {isLoadingCampaigns ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-coffee-brown/60">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-olive-green mb-2" />
                      <span>Loading campaign history...</span>
                    </td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-coffee-brown/60">
                      <Send className="h-8 w-8 mx-auto text-coffee-brown/30 mb-2" />
                      <p className="font-bold">No campaigns dispatched yet.</p>
                      <p className="text-[11px] mt-0.5">Use the Campaign Builder tab to create and broadcast your first promotional deal.</p>
                    </td>
                  </tr>
                ) : (
                  campaigns.map((camp) => (
                    <tr key={camp.id} className="hover:bg-warm-ivory/20 transition-colors">
                      <td className="px-5 py-3.5 font-bold text-coffee-brown">
                        {camp.name}
                      </td>
                      <td className="px-5 py-3.5 text-coffee-brown/80 max-w-xs truncate">
                        {camp.subject}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${
                            camp.status === "completed"
                              ? "bg-olive-green/10 text-olive-green"
                              : camp.status === "sending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-coffee-brown/10 text-coffee-brown"
                          }`}
                        >
                          {camp.status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold">
                        {camp.recipientsCount}
                      </td>
                      <td className="px-5 py-3.5 text-olive-green font-bold">
                        {camp.successCount}
                      </td>
                      <td className="px-5 py-3.5 text-coffee-brown/70">
                        {camp.sentAt
                          ? new Date(camp.sentAt).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "Draft"}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => setSelectedCampaignDetails(camp)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-olive-green hover:underline cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CONFIRM BROADCAST MODAL */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-md w-full shadow-2xl">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green mb-4">
              <Send className="h-6 w-6" />
            </div>

            <h3 className="text-lg font-bold text-coffee-brown">
              Confirm Campaign Broadcast
            </h3>

            <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed">
              You are about to broadcast <strong>&quot;{form.name}&quot;</strong> to{" "}
              <strong>{stats.active} active subscribers</strong> via Gmail SMTP.
            </p>

            <div className="mt-4 p-3 rounded-xl bg-warm-ivory/60 border border-natural-beige text-[11px] text-coffee-brown/80 space-y-1">
              <div><strong>Subject:</strong> {form.subject}</div>
              <div><strong>Recipients:</strong> {stats.active} consenting subscribers</div>
              <div><strong>Unsubscribe Link:</strong> Automatically injected in each email</div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="rounded-xl border border-natural-beige px-4 py-2.5 text-xs font-bold text-coffee-brown hover:bg-warm-ivory"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBroadcastCampaign}
                className="rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white px-5 py-2.5 text-xs font-bold shadow-sm cursor-pointer"
              >
                Confirm & Send Broadcast
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CAMPAIGN DETAILS MODAL */}
      {selectedCampaignDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-coffee-brown/60 backdrop-blur-xs animate-fadeIn">
          <div className="bg-white rounded-3xl border border-natural-beige p-6 sm:p-8 max-w-lg w-full shadow-2xl">
            <div className="flex items-center justify-between border-b border-natural-beige pb-3 mb-4">
              <h3 className="text-base font-bold text-coffee-brown">
                {selectedCampaignDetails.name}
              </h3>
              <button
                onClick={() => setSelectedCampaignDetails(null)}
                className="text-coffee-brown/60 hover:text-coffee-brown text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-3 text-xs text-coffee-brown">
              <div>
                <span className="font-bold text-coffee-brown/60 block text-[10px] uppercase">Subject</span>
                <p className="font-semibold">{selectedCampaignDetails.subject}</p>
              </div>

              <div>
                <span className="font-bold text-coffee-brown/60 block text-[10px] uppercase">Heading</span>
                <p>{selectedCampaignDetails.heading}</p>
              </div>

              <div>
                <span className="font-bold text-coffee-brown/60 block text-[10px] uppercase">Message Body</span>
                <p className="p-3 rounded-xl bg-warm-ivory/40 border border-natural-beige whitespace-pre-wrap">
                  {selectedCampaignDetails.message}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-natural-beige">
                <div className="p-2.5 rounded-xl bg-warm-ivory/50 text-center">
                  <span className="block text-[10px] text-coffee-brown/60">Recipients</span>
                  <strong className="text-sm">{selectedCampaignDetails.recipientsCount}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-olive-green/10 text-olive-green text-center">
                  <span className="block text-[10px]">Delivered</span>
                  <strong className="text-sm">{selectedCampaignDetails.successCount}</strong>
                </div>
                <div className="p-2.5 rounded-xl bg-terracotta/10 text-terracotta text-center">
                  <span className="block text-[10px]">Failed</span>
                  <strong className="text-sm">{selectedCampaignDetails.failureCount}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
