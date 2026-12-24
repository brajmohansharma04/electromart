"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  Zap, 
  ArrowRight, 
  Store, 
  AlertCircle,
  ShieldCheck,
  Loader2,
  LogIn
} from "lucide-react";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";
import { getApiConfigError } from "@/config/api";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const router = useRouter();
  const { adminLogin } = useAuth();
  const { showToast } = useToast();
  const apiConfigError = getApiConfigError();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError("Please enter both administrator email and password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await adminLogin(email.trim(), password);

      if (result.success && result.user) {
        showToast("Administrator Authenticated", "Welcome to ElectroMart Operations Portal.", "success");
        router.push("/admin/dashboard");
      } else {
        const message = result.message || "Invalid administrator credentials.";
        setError(message);
        showToast("Admin Sign In Failed", message, "warning");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reach server";
      setError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-warm-ivory flex flex-col justify-center items-center p-4 sm:p-6 animate-fadeIn">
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
          <div className="flex items-center justify-between pb-3 border-b border-natural-beige mb-5">
            <div>
              <h2 className="text-lg font-bold text-coffee-brown">
                Administrator Sign In
              </h2>
              <p className="text-xs text-coffee-brown/60 mt-0.5">
                Restricted to verified system administrators
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-olive-green" />
          </div>

          {(error || apiConfigError) && (
            <div className="mb-5 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-xs text-terracotta">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold">
                  {apiConfigError && !error ? "Configuration Error" : "Access Denied"}
                </p>
                <p className="mt-0.5 text-coffee-brown/80">{error || apiConfigError}</p>
                {(error || "").includes("/login") && (
                  <Link
                    href="/login"
                    className="mt-2 inline-flex items-center gap-1 font-bold text-olive-green hover:underline"
                  >
                    <span>Go to Customer Login</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Email Field */}
            <div>
              <label htmlFor="admin-email" className="block font-bold text-coffee-brown mb-1.5">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
                <input
                  id="admin-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="admin@electromart.com"
                  className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="admin-password" className="block font-bold text-coffee-brown mb-1.5">
                Administrator Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-natural-beige pl-10 pr-10 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown p-1 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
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
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying Admin Authorization...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Admin Dashboard</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Navigation Links Back */}
        <div className="flex items-center justify-between mt-6 px-2 text-xs font-semibold text-coffee-brown/70">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 hover:text-coffee-brown transition-colors"
          >
            <Store className="h-3.5 w-3.5 text-olive-green" />
            <span>Storefront</span>
          </Link>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-olive-green hover:underline transition-colors"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Customer Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
