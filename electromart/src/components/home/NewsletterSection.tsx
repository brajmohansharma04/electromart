"use client";

import React, { useState } from "react";
import { Mail, CheckCircle2, Sparkles, ArrowRight, Loader2, Tag, ShieldCheck } from "lucide-react";
import Container from "@/components/common/Container";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL } from "@/config/api";

export default function NewsletterSection() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [alreadySubscribed, setAlreadySubscribed] = useState(false);
  const [error, setError] = useState("");
  const { showToast } = useToast();

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your email address.");
      showToast("Email Required", "Please enter a valid email address.", "warning");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError("Please enter a valid email address (e.g. name@gmail.com).");
      showToast("Invalid Email", "Please enter a valid email address format.", "warning");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/subscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, source: "homepage_newsletter" }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setIsSubmitted(true);
        if (data.alreadySubscribed) {
          setAlreadySubscribed(true);
          showToast(
            "Already Subscribed!",
            "You are already an active ElectroMart VIP Insider.",
            "info"
          );
        } else {
          showToast(
            "Subscribed Successfully!",
            "Welcome! Use code ELECTRO10 for an extra 10% discount.",
            "success"
          );
        }
      } else {
        const msg = data.message || "Failed to process subscription.";
        setError(msg);
        showToast("Subscription Error", msg, "warning");
      }
    } catch {
      setError("Unable to connect to server. Please try again.");
      showToast("Network Error", "Unable to reach server. Please try again later.", "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-6 sm:py-10">
      <Container>
        <div className="relative rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-800 text-white border border-blue-400/40 p-8 sm:p-12 lg:p-16 overflow-hidden shadow-2xl text-center">
          
          {/* Subtle Accent Ambient Glows */}
          <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-sky-400/25 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-indigo-400/25 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
            
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold uppercase tracking-wider text-sky-200 mb-4 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <span>ElectroMart Insiders Club</span>
            </div>

            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              Unlock VIP Deals & New Tech Drops
            </h2>

            <p className="mt-3.5 text-xs sm:text-base text-blue-100 leading-relaxed max-w-lg font-normal">
              Subscribe to receive weekly certified drop alerts, exclusive discount codes, and hardware buying guides directly in your inbox.
            </p>

            {isSubmitted ? (
              <div className="mt-8 rounded-2xl bg-white/15 border border-white/30 p-6 max-w-md w-full animate-fadeIn backdrop-blur-md">
                <div className="flex items-center justify-center gap-2 text-white font-bold text-base mb-1">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  <span>
                    {alreadySubscribed ? "You're Already an Insider!" : "Welcome to ElectroMart VIP!"}
                  </span>
                </div>
                <p className="text-xs text-blue-100">
                  {alreadySubscribed
                    ? "Your email is confirmed. You can use your exclusive VIP coupon code anytime:"
                    : "Thank you for subscribing. Here is your exclusive 10% welcome coupon code:"}
                </p>
                <div className="mt-3.5 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 font-mono text-sm font-black text-blue-700 shadow-md">
                  <Tag className="h-4 w-4 text-blue-600" />
                  <span>ELECTRO10</span>
                </div>
                <p className="mt-2 text-[11px] text-blue-200">
                  Apply during checkout for an instant 10% discount on all eligible gadgets.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="mt-8 w-full max-w-md">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError("");
                      }}
                      placeholder="Enter your email (e.g. name@gmail.com)..."
                      disabled={isSubmitting}
                      className="w-full rounded-2xl bg-white pl-10 pr-4 py-3.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400 transition-all disabled:opacity-60 shadow-inner"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-950 hover:bg-slate-900 px-6 py-3.5 text-xs sm:text-sm font-bold text-white shadow-lg shadow-black/25 transition-all cursor-pointer shrink-0 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Joining...</span>
                      </>
                    ) : (
                      <>
                        <span>Join Club</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>

                {error && (
                  <p className="mt-2 text-xs text-rose-300 text-left font-medium">
                    {error}
                  </p>
                )}

                <div className="mt-4 flex items-center justify-center gap-3 text-[11px] text-blue-200">
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-sky-300" />
                    <span>Privacy Guaranteed</span>
                  </span>
                  <span>•</span>
                  <span>Zero Spam</span>
                  <span>•</span>
                  <span>One-Click Unsubscribe</span>
                </div>
              </form>
            )}

          </div>
        </div>
      </Container>
    </section>
  );
}
