"use client";

import React, { useState, useEffect } from "react";
import { 
  Star, 
  CheckCircle2, 
  Trash2, 
  Flag, 
  ShieldCheck, 
  Filter, 
  Loader2, 
  RefreshCw 
} from "lucide-react";
import { API_BASE_URL } from "@/config/api";

interface ReviewAdmin {
  _id: string;
  productSlug: string;
  userName: string;
  userEmail: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  status: "published" | "pending" | "flagged";
  createdAt: string;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewAdmin[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchReviews = React.useCallback(async () => {
    try {
      const url = `${API_BASE_URL}/api/reviews/admin/all?status=${statusFilter}`;
      const res = await fetch(url, { credentials: "include" });
      const data = await res.json();
      if (data.success && data.reviews) {
        setReviews(data.reviews);
      }
    } catch (err) {
      console.error("Error fetching admin reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void fetchReviews();
    }, 0);
    return () => clearTimeout(timerId);
  }, [fetchReviews]);

  const handleUpdateStatus = async (id: string, newStatus: ReviewAdmin["status"]) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) =>
          prev.map((r) => (r._id === id ? { ...r, status: newStatus } : r))
        );
      }
    } catch (err) {
      console.error("Error updating review status:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this review?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) => prev.filter((r) => r._id !== id));
      }
    } catch (err) {
      console.error("Error deleting review:", err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-600">
              <Star className="h-5 w-5 fill-current" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
              Customer Reviews Moderation
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Moderate submitted customer reviews, verified purchase ratings, and flag suspicious feedback.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="flagged">Flagged</option>
            <option value="pending">Pending</option>
          </select>

          <button
            type="button"
            onClick={fetchReviews}
            className="p-2 bg-white border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 font-bold uppercase tracking-wider text-[11px]">
                <th className="p-4">Customer</th>
                <th className="p-4">Product Slug</th>
                <th className="p-4">Rating & Review</th>
                <th className="p-4">Verified</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-blue-600" />
                    <span>Loading reviews...</span>
                  </td>
                </tr>
              ) : reviews.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400">
                    No customer reviews found.
                  </td>
                </tr>
              ) : (
                reviews.map((rev) => (
                  <tr key={rev._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-4">
                      <p className="font-bold text-slate-900">{rev.userName}</p>
                      <p className="text-[11px] text-slate-500">{rev.userEmail}</p>
                    </td>
                    <td className="p-4 font-mono font-medium text-slate-600 max-w-[160px] truncate">
                      {rev.productSlug}
                    </td>
                    <td className="p-4 max-w-sm">
                      <div className="flex items-center text-amber-500 mb-0.5">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3 w-3 fill-current" />
                        ))}
                      </div>
                      <p className="font-bold text-slate-900 text-xs">{rev.title}</p>
                      <p className="text-slate-600 text-[11px] line-clamp-2 mt-0.5">{rev.comment}</p>
                    </td>
                    <td className="p-4">
                      {rev.isVerifiedPurchase ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Verified</span>
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Unverified</span>
                      )}
                    </td>
                    <td className="p-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          rev.status === "published"
                            ? "bg-emerald-100 text-emerald-800"
                            : rev.status === "flagged"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {rev.status}
                      </span>
                    </td>
                    <td className="p-4 text-right space-x-2">
                      {rev.status !== "published" && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(rev._id, "published")}
                          className="px-2.5 py-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold text-[10px] cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {rev.status !== "flagged" && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(rev._id, "flagged")}
                          className="px-2.5 py-1 rounded-lg text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold text-[10px] cursor-pointer"
                        >
                          Flag
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(rev._id)}
                        className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer inline-flex items-center"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
