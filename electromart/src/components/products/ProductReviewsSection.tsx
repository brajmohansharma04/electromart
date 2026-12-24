"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { 
  Star, 
  CheckCircle2, 
  ThumbsUp, 
  MessageSquarePlus, 
  Trash2, 
  X, 
  Filter, 
  Sparkles, 
  Loader2,
  ShieldCheck,
  AlertCircle
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL } from "@/config/api";

interface ReviewItem {
  _id: string;
  userName: string;
  userEmail: string;
  user: string;
  rating: number;
  title: string;
  comment: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  votedUsers?: string[];
  createdAt: string;
}

interface ProductReviewsSectionProps {
  productSlug: string;
  productName: string;
}

export default function ProductReviewsSection({
  productSlug,
  productName,
}: ProductReviewsSectionProps) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [averageRating, setAverageRating] = useState(4.8);
  const [ratingBreakdown, setRatingBreakdown] = useState<{ [key: number]: number }>({
    5: 0, 4: 0, 3: 0, 2: 0, 1: 0
  });
  const [userHasReviewed, setUserHasReviewed] = useState(false);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [sortOption, setSortOption] = useState<"recent" | "highest" | "lowest" | "helpful">("recent");
  const [selectedStar, setSelectedStar] = useState<number | null>(null);

  // Review Form Modal
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [formRating, setFormRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [formTitle, setFormTitle] = useState("");
  const [formComment, setFormComment] = useState("");
  const [formImage, setFormImage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchReviews = React.useCallback(async () => {
    setLoading(true);
    try {
      let url = `${API_BASE_URL}/api/reviews/product/${productSlug}?sort=${sortOption}`;
      if (selectedStar) {
        url += `&rating=${selectedStar}`;
      }
      const res = await fetch(url, { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setReviews(data.reviews || []);
        setTotalCount(data.totalCount || 0);
        setAverageRating(data.averageRating || 4.8);
        setRatingBreakdown(data.ratingBreakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
        setUserHasReviewed(data.userHasReviewed || false);
      }
    } catch (err) {
      console.error("Error fetching reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [productSlug, sortOption, selectedStar]);

  useEffect(() => {
    const timerId = setTimeout(() => {
      void fetchReviews();
    }, 0);
    return () => clearTimeout(timerId);
  }, [fetchReviews]);

  const handleVoteHelpful = async (reviewId: string) => {
    if (!user) {
      showToast("Sign In Required", "Please sign in to vote on reviews.", "info");
      return;
    }

    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${reviewId}/vote`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId ? { ...r, helpfulVotes: data.helpfulVotes } : r
          )
        );
      }
    } catch (err) {
      console.error("Error voting:", err);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm("Are you sure you want to delete your review?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews/${reviewId}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        showToast("Review Deleted", "Your review has been removed.", "info");
        fetchReviews();
      }
    } catch (err) {
      console.error("Error deleting review:", err);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Sign In Required", "Please sign in to write a review.", "warning");
      return;
    }
    if (!formTitle.trim() || !formComment.trim()) {
      setFormError("Please fill in both the title and detailed comments.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          productSlug,
          rating: formRating,
          title: formTitle.trim(),
          comment: formComment.trim(),
          images: formImage.trim() ? [formImage.trim()] : [],
        }),
      });
      const data = await res.json();

      if (data.success) {
        showToast("Review Submitted!", "Thank you! Your verified review is published.", "success");
        setIsWriteModalOpen(false);
        setFormTitle("");
        setFormComment("");
        setFormImage("");
        fetchReviews();
      } else {
        setFormError(data.message || "Failed to submit review.");
      }
    } catch (err: unknown) {
      console.error("Error submitting review:", err);
      setFormError("Error submitting review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const ratingDescriptions: { [key: number]: string } = {
    1: "Poor experience",
    2: "Fair / Below Average",
    3: "Average performance",
    4: "Very Good quality",
    5: "Excellent / Highly Recommended",
  };

  return (
    <div className="space-y-8">
      {/* 1. Header Overview & Distribution */}
      <div className="bg-slate-50/70 rounded-3xl p-6 sm:p-8 border border-slate-200/80 flex flex-col md:flex-row items-center gap-8">
        {/* Left: Big Average */}
        <div className="text-center md:text-left shrink-0">
          <div className="text-5xl font-black text-slate-900 tracking-tight">
            {averageRating.toFixed(1)}
          </div>
          <div className="flex items-center justify-center md:justify-start text-amber-500 my-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star
                key={s}
                className={`h-5 w-5 ${
                  s <= Math.round(averageRating) ? "fill-current" : "text-slate-300"
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Based on {totalCount} verified ratings
          </p>
        </div>

        {/* Center: Rating Distribution Bars */}
        <div className="flex-1 w-full max-w-md space-y-2">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = ratingBreakdown[star] || 0;
            const percentage = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-bold text-slate-700 shrink-0 flex items-center gap-1">
                  <span>{star}</span>
                  <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                </span>
                <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className="w-10 text-right font-medium text-slate-500 shrink-0 text-[11px]">
                  {count}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right: Write Review CTA */}
        <div className="text-center shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!user) {
                showToast("Sign In Required", "Please log in to leave a review.", "warning");
                return;
              }
              setIsWriteModalOpen(true);
            }}
            className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/25 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>{userHasReviewed ? "Update Your Review" : "Write a Review"}</span>
          </button>
          <p className="text-[11px] text-slate-500 mt-2">
            Verified buyers get a verified badge
          </p>
        </div>
      </div>

      {/* 2. Filter & Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        {/* Star Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedStar(null)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedStar === null
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            All Ratings ({totalCount})
          </button>
          {[5, 4, 3, 2, 1].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedStar(selectedStar === s ? null : s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                selectedStar === s
                  ? "bg-blue-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              <span>{s}</span>
              <Star className="h-3 w-3 fill-current" />
            </button>
          ))}
        </div>

        {/* Sort Dropdown */}
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Sort by:</span>
          <select
            value={sortOption}
            onChange={(e) =>
              setSortOption(e.target.value as "recent" | "highest" | "lowest" | "helpful")
            }
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* 3. Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-xs">
            <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-blue-600" />
            <span>Loading verified reviews...</span>
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs bg-slate-50 rounded-3xl border border-dashed border-slate-200">
            No reviews match your selected filter. Be the first to review this product!
          </div>
        ) : (
          reviews.map((rev) => {
            const isAuthor = user && rev.userEmail === user.email;
            return (
              <div
                key={rev._id}
                className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs hover:border-slate-300 transition-all space-y-3"
              >
                {/* Author row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-2xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm uppercase">
                      {rev.userName ? rev.userName[0] : "U"}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          {rev.userName}
                        </span>
                        {rev.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Verified Purchase</span>
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>

                  {/* Actions: delete own review */}
                  {isAuthor && (
                    <button
                      type="button"
                      onClick={() => handleDeleteReview(rev._id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                      title="Delete your review"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Rating & Title */}
                <div>
                  <div className="flex items-center text-amber-500 mb-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`h-3.5 w-3.5 ${
                          s <= rev.rating ? "fill-current" : "text-slate-200"
                        }`}
                      />
                    ))}
                  </div>
                  <h4 className="font-extrabold text-slate-900 text-sm">
                    {rev.title}
                  </h4>
                </div>

                {/* Comment Text */}
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {rev.comment}
                </p>

                {/* Review Images if any */}
                {rev.images && rev.images.length > 0 && (
                  <div className="flex gap-2 pt-1">
                    {rev.images.map((imgUrl, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200">
                        <Image src={imgUrl} alt="Review attachment" fill className="object-cover" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Bottom Helpful Bar */}
                <div className="pt-2 flex items-center justify-between text-xs text-slate-500 border-t border-slate-100">
                  <span className="text-[11px]">
                    {rev.helpfulVotes > 0
                      ? `${rev.helpfulVotes} people found this helpful`
                      : "Was this review helpful?"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleVoteHelpful(rev._id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 hover:bg-blue-50 hover:text-blue-600 border border-slate-200 transition-colors font-bold text-xs cursor-pointer"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    <span>Helpful ({rev.helpfulVotes || 0})</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. Write Review Modal */}
      {isWriteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-lg rounded-3xl bg-white border border-slate-200 p-6 sm:p-7 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-100 text-blue-600">
                  <Star className="h-5 w-5 fill-current" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">
                    Write a Product Review
                  </h3>
                  <p className="text-xs text-slate-500 truncate max-w-xs">{productName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWriteModalOpen(false)}
                className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="mt-5 space-y-4 text-xs">
              {/* Star Rating Picker */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Overall Rating *
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onMouseEnter={() => setHoverRating(s)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setFormRating(s)}
                        className="p-1 cursor-pointer transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            s <= (hoverRating || formRating)
                              ? "fill-amber-500 text-amber-500"
                              : "text-slate-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-slate-600 ml-2">
                    {ratingDescriptions[hoverRating || formRating]}
                  </span>
                </div>
              </div>

              {/* Review Headline */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Review Headline / Title *
                </label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Exceptional sound clarity & durable battery life"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Written Comment */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Detailed Experience & Comments *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formComment}
                  onChange={(e) => setFormComment(e.target.value)}
                  placeholder="Describe the build quality, performance, packaging, and real-world usage..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:ring-2 focus:ring-blue-500 leading-relaxed"
                />
              </div>

              {/* Optional Image */}
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Product Image URL (Optional)
                </label>
                <input
                  type="url"
                  value={formImage}
                  onChange={(e) => setFormImage(e.target.value)}
                  placeholder="https://example.com/my-photo.jpg"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsWriteModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Submit Verified Review</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
