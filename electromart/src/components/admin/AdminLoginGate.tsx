"use client";

import React, { useState } from "react";
import Link from "next/link";
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  Zap, 
  ArrowRight, 
  Store, 
  AlertCircle
} from "lucide-react";

interface AdminLoginGateProps {
  onLoginSuccess: () => void;
}

import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

export default function AdminLoginGate({ onLoginSuccess }: AdminLoginGateProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter both administrator email and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await parseApiJson<{
        success?: boolean;
        message?: string;
        user?: { role?: string };
      }>(res);

      if (res.ok && data.success && data.user) {
        if (data.user.role !== "admin") {
          setIsSubmitting(false);
          setError("Access denied: This account does not possess administrator privileges.");
          return;
        }

        if (typeof window !== "undefined") {
          localStorage.setItem("electromart_admin_auth", "true");
        }
        setIsSubmitting(false);
        onLoginSuccess();
      } else {
        setIsSubmitting(false);
        setError(data.message || "Invalid administrator credentials.");
      }
    } catch (err: unknown) {
      setIsSubmitting(false);
      const detail =
        getApiConfigError() ||
        (err instanceof Error ? err.message : "Unable to connect to authentication server.");
      setError(`Network error: ${detail}`);
    }
  };

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col justify-center items-center p-4 sm:p-6 animate-fadeIn">
      {/* Container */}
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-coffee-brown text-warm-ivory shadow-md mb-4">
            <Zap className="h-8 w-8 fill-current text-sage-green" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
            Electro<span className="text-olive-green">Admin</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-coffee-brown/70">
            Operations, Orders & Catalog Management Portal
          </p>

          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-natural-beige/60 text-coffee-brown text-[11px] font-bold uppercase tracking-wider">
            <Lock className="h-3.5 w-3.5 text-olive-green" />
            <span>Authorized Personnel Only</span>
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-md">
          <h2 className="text-lg font-bold text-coffee-brown pb-2 border-b border-natural-beige">
            Administrator Sign In
          </h2>
          <p className="mt-1 text-xs text-coffee-brown/60 mb-5">
            Enter your credentials to access the live operations dashboard.
          </p>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-xs text-terracotta">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Email Field */}
            <div>
              <label htmlFor="adminEmail" className="block font-bold text-coffee-brown mb-1.5">
                Admin Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
                <input
                  id="adminEmail"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="admin@electromart.com"
                  className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="adminPassword" className="block font-bold text-coffee-brown mb-1.5">
                Admin Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
                <input
                  id="adminPassword"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-natural-beige pl-10 pr-10 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3.5 px-4 font-bold text-sm shadow-sm transition-all cursor-pointer mt-2"
            >
              <span>{isSubmitting ? "Authenticating Admin..." : "Sign In to Dashboard"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Return to Customer Store */}
        <div className="text-center mt-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-coffee-brown/70 hover:text-coffee-brown transition-colors"
          >
            <Store className="h-3.5 w-3.5 text-olive-green" />
            <span>Return to Customer Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
