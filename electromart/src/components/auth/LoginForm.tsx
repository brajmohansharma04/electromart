"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Loader2 } from "lucide-react";
import { useToast } from "@/components/common/Toast";
import { useAuth } from "@/providers/AuthProvider";
import WelcomeCelebrationModal from "@/components/auth/WelcomeCelebrationModal";

export default function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [showWelcome, setShowWelcome] = useState(false);
  const [loggedInCustomerName, setLoggedInCustomerName] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("/");

  const router = useRouter();
  const { showToast } = useToast();
  const { login } = useAuth();

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errs.email = "Email address is required.";
    } else if (!email.includes("@") || !email.includes(".")) {
      errs.email = "Please enter a valid email address.";
    }

    if (!password) {
      errs.password = "Password is required.";
    } else if (password.length < 6) {
      errs.password = "Password must be at least 6 characters.";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setServerError(null);
    if (!validate()) return;

    setIsLoading(true);

    try {
      // Authenticate account
      const result = await login(email.trim(), password);

      if (result.success && result.user) {
        // If an administrator signs in, redirect to operations portal
        if (result.user.role === "admin") {
          showToast("Administrator Authenticated", "Welcome! Redirecting to Operations Dashboard...", "success");
          router.push("/admin/dashboard");
          return;
        }

        const params = new URLSearchParams(window.location.search);
        let redirectParam = params.get("redirect");

        // If redirect param is not provided in URL, check pending cart action returnUrl
        if (!redirectParam && typeof window !== "undefined") {
          try {
            const rawPending = localStorage.getItem("electromart_pending_cart_action");
            if (rawPending) {
              const parsed = JSON.parse(rawPending);
              if (parsed.returnUrl) {
                redirectParam = parsed.returnUrl;
              }
            }
          } catch {
            // ignore
          }
        }

        // Determine destination: default to homepage '/' unless specific non-auth/non-admin returnUrl requested
        const isValidRedirect = 
          Boolean(
            redirectParam && 
            redirectParam.startsWith("/") && 
            !redirectParam.startsWith("/admin") && 
            !redirectParam.startsWith("/login") && 
            !redirectParam.startsWith("/register") &&
            redirectParam !== "/login"
          );

        const targetDestination: string = (isValidRedirect && redirectParam) ? redirectParam : "/";

        setDestinationUrl(targetDestination);
        setLoggedInCustomerName(result.user.name);
        setShowWelcome(true);
      } else {
        const message = result.message || "Invalid email or password.";
        setServerError(message);
        showToast("Login Failed", message, "warning");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unable to reach server";
      setServerError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl bg-white border border-natural-beige p-7 sm:p-9 shadow-sm">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-natural-beige/60 text-[11px] font-bold text-coffee-brown uppercase tracking-wider mb-2">
          <ShieldCheck className="h-3.5 w-3.5 text-olive-green" />
          <span>Customer Sign In</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-coffee-brown tracking-tight">
          Welcome to ElectroMart
        </h1>
        <p className="mt-1.5 text-xs text-coffee-brown/70">
          Sign in to access your orders, account profile, and addresses.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Server Error Alert */}
        {serverError && (
          <div className="p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-terracotta">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-xs">Sign In Failed</p>
              <p className="text-[11px] text-coffee-brown/80 mt-0.5">{serverError}</p>
            </div>
          </div>
        )}

        {/* Email Field */}
        <div>
          <label htmlFor="login-email" className="block text-xs font-bold text-coffee-brown mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
              }}
              placeholder="name@example.com"
              className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-4 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                errors.email
                  ? "border-terracotta focus:border-terracotta"
                  : "border-natural-beige focus:border-olive-green"
              }`}
            />
          </div>
          {errors.email && (
            <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.email}</p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-xs font-bold text-coffee-brown">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[11px] font-semibold text-olive-green hover:underline cursor-pointer"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              }}
              placeholder="Enter your password"
              className={`w-full rounded-xl border bg-warm-ivory/30 pl-10 pr-10 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:bg-white focus:outline-none transition-all ${
                errors.password
                  ? "border-terracotta focus:border-terracotta"
                  : "border-natural-beige focus:border-olive-green"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown cursor-pointer p-0.5"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-[11px] text-terracotta font-medium">{errors.password}</p>
          )}
        </div>

        {/* Remember Me */}
        <div className="flex items-center gap-2 pt-1">
          <input
            id="remember-me"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-natural-beige text-olive-green accent-olive-green cursor-pointer"
          />
          <label htmlFor="remember-me" className="text-xs text-coffee-brown/80 cursor-pointer select-none">
            Keep me signed in on this device
          </label>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3 text-sm font-bold shadow-sm transition-all cursor-pointer disabled:opacity-60 active:scale-98 disabled:cursor-not-allowed"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Footer Links */}
      <div className="mt-6 pt-5 border-t border-natural-beige text-center">
        <p className="text-xs text-coffee-brown/75">
          Don&apos;t have an account yet?{" "}
          <Link href="/register" className="font-bold text-olive-green hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
      {/* Welcome Celebration Modal for Existing Customer Login */}
      {showWelcome && (
        <WelcomeCelebrationModal
          isOpen={showWelcome}
          isNewCustomer={false}
          customerName={loggedInCustomerName}
          onComplete={() => {
            setShowWelcome(false);
            const target = (destinationUrl && !destinationUrl.startsWith("/login") && !destinationUrl.startsWith("/register")) ? destinationUrl : "/";
            if (typeof window !== "undefined") {
              window.location.href = target;
            } else {
              router.push(target);
            }
          }}
        />
      )}
    </div>
  );
}
