"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Lock, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ShieldCheck, 
  ArrowRight,
  Sparkles,
  KeyRound
} from "lucide-react";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  // Load email and token from URL or sessionStorage
  useEffect(() => {
    const timerId = setTimeout(() => {
      const urlEmail = searchParams.get("email");
      const urlToken = searchParams.get("token");

      let resolvedEmail = urlEmail;
      let resolvedToken = urlToken;

      if (!resolvedEmail && typeof window !== "undefined") {
        resolvedEmail = sessionStorage.getItem("electromart_reset_email");
      }
      if (!resolvedToken && typeof window !== "undefined") {
        resolvedToken = sessionStorage.getItem("electromart_reset_token");
      }

      if (resolvedEmail) setEmail(resolvedEmail);
      if (resolvedToken) setResetToken(resolvedToken);

      if (!resolvedToken) {
        setError("No valid password reset session detected. Please request a new verification code.");
      }
    }, 0);

    return () => clearTimeout(timerId);
  }, [searchParams]);

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: "Empty", color: "bg-natural-beige" };
    let score = 0;
    if (pass.length >= 6) score += 1;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score += 1;
    if (/\d/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score: 1, label: "Weak", color: "bg-terracotta" };
    if (score <= 3) return { score: 2, label: "Medium", color: "bg-amber-500" };
    return { score: 3, label: "Strong", color: "bg-olive-green" };
  };

  const strength = getPasswordStrength(newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!resetToken) {
      setError("Your reset authorization token is missing or has expired. Please verify your email again.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          resetToken: resetToken.trim(),
          newPassword,
          confirmPassword,
        }),
      });

      const data = await parseApiJson<{ success?: boolean; message?: string }>(res);

      if (res.ok && data.success) {
        setIsSuccess(true);
        // Clear reset token storage
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("electromart_reset_email");
          sessionStorage.removeItem("electromart_reset_token");
        }
        showToast("Password Reset Successful", "You can now log in with your new password.", "success");
      } else {
        const msg = data.message || "Failed to reset password. Please try again.";
        setError(msg);
        showToast("Reset Failed", msg, "warning");
      }
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : getApiConfigError() || "Unable to contact authentication server.";
      setError(`Connection error: ${detail}`);
      showToast("Network Error", detail, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  // SUCCESS ANIMATION SCREEN
  if (isSuccess) {
    return (
      <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-8 shadow-sm text-center animate-fadeIn">
        <div className="relative mx-auto mb-5 inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-olive-green/10 text-olive-green">
          <CheckCircle2 className="h-10 w-10 animate-bounce" />
          <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-amber-500 animate-pulse" />
        </div>

        <span className="inline-block px-3 py-1 rounded-full bg-olive-green/10 text-olive-green text-[11px] font-bold uppercase tracking-wider mb-2">
          Security Verified
        </span>

        <h2 className="text-2xl font-extrabold text-coffee-brown tracking-tight">
          Password Reset Successfully!
        </h2>

        <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed max-w-xs mx-auto">
          Your ElectroMart password has been securely updated. You can now sign in using your new credentials.
        </p>

        <div className="mt-8 space-y-3">
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white py-3.5 px-4 font-bold text-xs shadow-sm transition-all"
          >
            <span>Proceed to Sign In</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-sm">
      {/* Brand Header */}
      <div className="text-center mb-6">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-ivory text-olive-green mb-3 border border-natural-beige/60">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
          Set New Password
        </h1>
        <p className="mt-1.5 text-xs text-coffee-brown/70">
          Enter and confirm your new secure password for {email || "your account"}.
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-5 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-terracotta">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-xs">Security Notice</p>
            <p className="text-[11px] text-coffee-brown/80 mt-0.5">{error}</p>
            {error.includes("expired") && (
              <Link
                href="/forgot-password"
                className="mt-2 inline-flex items-center gap-1 font-bold text-olive-green hover:underline text-[11px]"
              >
                <span>Request New Verification Code</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* New Password */}
        <div>
          <label htmlFor="new-password" className="block text-xs font-bold text-coffee-brown mb-1.5">
            New Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
            <input
              id="new-password"
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="At least 6 characters"
              className="w-full rounded-xl border border-natural-beige bg-warm-ivory/30 pl-10 pr-10 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none transition-all"
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown cursor-pointer p-0.5"
            >
              {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="mt-2 space-y-1">
              <div className="flex justify-between items-center text-[10px] text-coffee-brown/70 font-semibold">
                <span>Strength:</span>
                <span className={strength.score === 3 ? "text-olive-green" : strength.score === 2 ? "text-amber-600" : "text-terracotta"}>
                  {strength.label}
                </span>
              </div>
              <div className="h-1.5 w-full bg-natural-beige/40 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${strength.color}`}
                  style={{ width: `${(strength.score / 3) * 100}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label htmlFor="confirm-password" className="block text-xs font-bold text-coffee-brown mb-1.5">
            Confirm New Password
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
            <input
              id="confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Re-enter your new password"
              className="w-full rounded-xl border border-natural-beige bg-warm-ivory/30 pl-10 pr-10 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none transition-all"
              required
              minLength={6}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-coffee-brown/40 hover:text-coffee-brown cursor-pointer p-0.5"
            >
              {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {confirmPassword && newPassword !== confirmPassword && (
            <p className="mt-1 text-[11px] text-terracotta font-medium">Passwords do not match.</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading || !resetToken || newPassword.length < 6 || newPassword !== confirmPassword}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3 px-4 font-bold text-xs shadow-sm transition-all cursor-pointer mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Updating Password in MongoDB...</span>
            </>
          ) : (
            <>
              <span>Save New Password</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      {/* Return to Sign In */}
      <div className="mt-6 pt-4 border-t border-natural-beige text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/70 hover:text-olive-green transition-colors"
        >
          <span>Cancel & Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}
