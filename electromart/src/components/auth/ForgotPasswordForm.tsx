"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Mail, 
  ArrowLeft, 
  ArrowRight, 
  KeyRound, 
  ShieldCheck, 
  AlertCircle, 
  Loader2, 
  RotateCcw,
  CheckCircle2
} from "lucide-react";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

export default function ForgotPasswordForm() {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [otpValues, setOtpValues] = useState<string[]>(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const router = useRouter();
  const { showToast } = useToast();

  // Cooldown countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Focus first OTP box when transitioning to OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  // Handle Request OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        maskedEmail?: string;
        cooldownSeconds?: number;
        message?: string;
      }>(res);

      if (res.ok && data.success) {
        setMaskedEmail(data.maskedEmail || cleanEmail);
        setResendCooldown(data.cooldownSeconds || 60);
        setStep("otp");
        showToast("Verification Code Sent", "Please check your Gmail inbox or spam folder.", "success");
      } else {
        const msg = data.message || "Failed to send reset code. Please try again.";
        setError(msg);
        showToast("Notice", msg, "warning");
      }
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : getApiConfigError() || "Unable to reach authentication server.";
      setError(`Connection error: ${detail}`);
      showToast("Network Error", detail, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle OTP Inputs
  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return; // numbers only

    const newOtp = [...otpValues];
    newOtp[index] = val.slice(-1); // only keep last character
    setOtpValues(newOtp);

    if (val && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otpValues[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pasted)) {
      const digits = pasted.split("");
      setOtpValues(digits);
      otpInputRefs.current[5]?.focus();
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const otpCode = otpValues.join("");
    if (otpCode.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/verify-password-reset-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otpCode,
        }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        resetToken?: string;
        message?: string;
      }>(res);

      if (res.ok && data.success && data.resetToken) {
        showToast("Code Verified", "Please enter your new password.", "success");
        // Save token in sessionStorage as a safeguard
        if (typeof window !== "undefined") {
          sessionStorage.setItem("electromart_reset_email", email.trim().toLowerCase());
          sessionStorage.setItem("electromart_reset_token", data.resetToken);
        }
        // Redirect to /reset-password
        router.push(
          `/reset-password?email=${encodeURIComponent(email.trim().toLowerCase())}&token=${encodeURIComponent(data.resetToken)}`
        );
      } else {
        const msg = data.message || "Invalid or expired verification code.";
        setError(msg);
        showToast("Verification Failed", msg, "warning");
      }
    } catch (err: unknown) {
      const detail = err instanceof Error ? err.message : getApiConfigError() || "Unable to reach authentication server.";
      setError(`Connection error: ${detail}`);
      showToast("Network Error", detail, "warning");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || isResending) return;
    setError(null);
    setIsResending(true);

    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/resend-password-reset-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await parseApiJson<{
        success?: boolean;
        cooldownSeconds?: number;
        message?: string;
      }>(res);

      if (res.ok && data.success) {
        setResendCooldown(data.cooldownSeconds || 60);
        setOtpValues(["", "", "", "", "", ""]);
        otpInputRefs.current[0]?.focus();
        showToast("New Code Dispatched", "A fresh 6-digit code was sent to your email.", "success");
      } else {
        const msg = data.message || "Failed to resend code.";
        setError(msg);
        showToast("Notice", msg, "warning");
      }
    } catch {
      setError("Network error while requesting new verification code.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-sm">
      {/* Brand Header */}
      <div className="text-center mb-6">
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-ivory text-olive-green mb-3 border border-natural-beige/60">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
          {step === "email" ? "Forgot Your Password?" : "Verify Reset Code"}
        </h1>
        <p className="mt-1.5 text-xs text-coffee-brown/70">
          {step === "email"
            ? "Enter your registered Gmail address to receive a secure 6-digit verification code."
            : `Enter the 6-digit code sent to ${maskedEmail || email}.`}
        </p>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="mb-5 p-3.5 rounded-2xl bg-terracotta/10 border border-terracotta/30 flex items-start gap-2.5 text-terracotta">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-bold text-xs">Security Notice</p>
            <p className="text-[11px] text-coffee-brown/80 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* STEP 1: EMAIL INPUT */}
      {step === "email" && (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-xs font-bold text-coffee-brown mb-1.5">
              Registered Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40 pointer-events-none" />
              <input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-natural-beige bg-warm-ivory/30 pl-10 pr-4 py-2.5 text-xs text-coffee-brown placeholder:text-coffee-brown/40 focus:border-olive-green focus:bg-white focus:outline-none transition-all"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3 px-4 font-bold text-xs shadow-sm transition-all cursor-pointer mt-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Dispatching Verification Code...</span>
              </>
            ) : (
              <>
                <span>Send Verification Code</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* STEP 2: 6-DIGIT OTP INPUT */}
      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-coffee-brown mb-2 text-center">
              Enter 6-Digit Verification Code
            </label>
            <div className="flex justify-between gap-2 max-w-xs mx-auto">
              {otpValues.map((val, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    otpInputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={val}
                  onChange={(e) => handleOtpChange(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  onPaste={handlePaste}
                  className="w-11 h-12 text-center text-lg font-extrabold text-coffee-brown bg-warm-ivory/40 border border-natural-beige rounded-xl focus:border-olive-green focus:bg-white focus:outline-none transition-all"
                />
              ))}
            </div>
            <p className="mt-2 text-center text-[11px] text-coffee-brown/60">
              Code expires in 5 minutes. Check spam folder if not received.
            </p>
          </div>

          <button
            type="submit"
            disabled={isLoading || otpValues.join("").length !== 6}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark disabled:opacity-50 text-pure-white py-3 px-4 font-bold text-xs shadow-sm transition-all cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Verifying Security Code...</span>
              </>
            ) : (
              <>
                <span>Verify & Proceed to Reset</span>
                <CheckCircle2 className="h-4 w-4" />
              </>
            )}
          </button>

          {/* Resend Cooldown Strip */}
          <div className="pt-2 border-t border-natural-beige/60 flex items-center justify-between text-xs text-coffee-brown">
            <button
              type="button"
              onClick={() => {
                setStep("email");
                setOtpValues(["", "", "", "", "", ""]);
                setError(null);
              }}
              className="text-[11px] text-coffee-brown/70 hover:text-coffee-brown font-medium underline"
            >
              Change Email
            </button>

            {resendCooldown > 0 ? (
              <span className="text-[11px] text-coffee-brown/60 font-semibold">
                Resend in <strong>{resendCooldown}s</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-olive-green hover:underline cursor-pointer disabled:opacity-50"
              >
                {isResending ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
                <span>Resend Code</span>
              </button>
            )}
          </div>
        </form>
      )}

      {/* Back to Login Footer */}
      <div className="mt-6 pt-4 border-t border-natural-beige text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown/70 hover:text-olive-green transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </div>
  );
}
