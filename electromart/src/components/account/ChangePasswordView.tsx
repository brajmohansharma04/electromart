"use client";

import React, { useState, useRef, useEffect } from "react";
import { 
  Lock, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Check, 
  AlertCircle, 
  Loader2, 
  Mail, 
  ArrowLeft, 
  RotateCcw,
  CheckCircle2,
  Clock,
  KeyRound
} from "lucide-react";
import { 
  requestPasswordChangeOtp, 
  resendPasswordChangeOtp, 
  verifyPasswordChangeOtp 
} from "@/services/accountService";
import { useToast } from "@/components/common/Toast";

export default function ChangePasswordView() {
  const [step, setStep] = useState<"form" | "otp">("form");

  // Form inputs
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // OTP inputs
  const [targetEmail, setTargetEmail] = useState("");
  const [otpValues, setOtpValues] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const { showToast } = useToast();

  // Cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  // Focus first OTP field when entering OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  // Password validation metrics
  const hasMinLength = newPassword.length >= 6;
  const hasNumber = /\d/.test(newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  // Step 1: Request OTP
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError("Please enter your current account password.");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setError("New password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password cannot be identical to your current password.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await requestPasswordChangeOtp({
        currentPassword,
        newPassword,
        confirmPassword,
      });

      if (res.success) {
        setTargetEmail(res.email || "your registered Gmail");
        setCooldown(res.cooldownSeconds || 60);
        setOtpValues(["", "", "", "", "", ""]);
        setStep("otp");
        showToast(
          "OTP Sent to Gmail",
          `A 6-digit verification code was sent to ${res.email || "your registered Gmail"}.`,
          "success"
        );
      } else {
        const msg = res.message || "Failed to initiate password change.";
        setError(msg);
        showToast("Error", msg, "warning");
      }
    } catch {
      const msg = "Unable to connect to the authentication server. Please try again.";
      setError(msg);
      showToast("Network Error", msg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Step 2: Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true);
    setError(null);

    try {
      const res = await resendPasswordChangeOtp();
      if (res.success) {
        setCooldown(res.cooldownSeconds || 60);
        setOtpValues(["", "", "", "", "", ""]);
        showToast("New Code Sent", "A fresh verification OTP has been sent to your Gmail.", "success");
        otpInputRefs.current[0]?.focus();
      } else {
        const msg = res.message || "Failed to resend verification code.";
        setError(msg);
        showToast("Resend Failed", msg, "warning");
      }
    } catch {
      const msg = "Unable to resend OTP. Please check your network connection.";
      setError(msg);
      showToast("Network Error", msg, "warning");
    } finally {
      setIsResending(false);
    }
  };

  // OTP inputs handling
  const handleOtpChange = (index: number, val: string) => {
    if (!/^\d*$/.test(val)) return;

    const newOtp = [...otpValues];
    newOtp[index] = val.slice(-1);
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

  // Step 3: Verify OTP and finalize password change
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const otpCode = otpValues.join("");
    if (otpCode.length !== 6) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await verifyPasswordChangeOtp({ otp: otpCode });

      if (res.success) {
        setSuccess("Password updated successfully! Your account credentials have been secured.");
        showToast("Password Updated", "Your password has been changed successfully.", "success");
        // Reset everything
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setOtpValues(["", "", "", "", "", ""]);
        setStep("form");
      } else {
        const msg = res.message || "Invalid verification code. Please check and try again.";
        setError(msg);
        showToast("Verification Failed", msg, "warning");
      }
    } catch {
      const msg = "Network error: Failed to verify code. Please try again.";
      setError(msg);
      showToast("Network Error", msg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-slate-200/80 p-6 sm:p-8 shadow-sm max-w-2xl animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3 pb-5 border-b border-slate-100 mb-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-500/10">
          {step === "form" ? <Lock className="h-6 w-6" /> : <Mail className="h-6 w-6" />}
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            {step === "form" ? "Change Account Password" : "Enter Gmail Verification Code"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {step === "form"
              ? "Ensure your account is protected with strong credentials and Gmail OTP verification."
              : `A 6-digit security code was dispatched to ${targetEmail}.`}
          </p>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-xs text-rose-800 animate-shake">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
          <span className="font-medium leading-relaxed">{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-6 rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
          <span className="font-medium leading-relaxed">{success}</span>
        </div>
      )}

      {step === "form" ? (
        /* STEP 1: PASSWORD FORM */
        <form onSubmit={handleRequestOtp} className="space-y-5">
          {/* Current Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Current Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showCurrent ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password..."
                required
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-xs sm:text-sm text-slate-900 bg-slate-50/50 focus:border-blue-600 focus:bg-white focus:outline-none transition-all pr-11"
              />
              <button
                type="button"
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition-colors"
                aria-label={showCurrent ? "Hide current password" : "Show current password"}
              >
                {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              New Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter at least 6 characters..."
                required
                minLength={6}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-xs sm:text-sm text-slate-900 bg-slate-50/50 focus:border-blue-600 focus:bg-white focus:outline-none transition-all pr-11"
              />
              <button
                type="button"
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition-colors"
                aria-label={showNew ? "Hide new password" : "Show new password"}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {/* Password Requirements Checklist */}
            {newPassword.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
                <span className={`inline-flex items-center gap-1.5 ${hasMinLength ? "text-emerald-600 font-semibold" : "text-slate-400"}`}>
                  <Check className={`h-3 w-3 ${hasMinLength ? "text-emerald-600" : "text-slate-300"}`} />
                  <span>At least 6 characters</span>
                </span>
                <span className={`inline-flex items-center gap-1.5 ${hasNumber ? "text-emerald-600 font-semibold" : "text-slate-400"}`}>
                  <Check className={`h-3 w-3 ${hasNumber ? "text-emerald-600" : "text-slate-300"}`} />
                  <span>Contains a number</span>
                </span>
                <span className={`inline-flex items-center gap-1.5 ${hasSpecial ? "text-emerald-600 font-semibold" : "text-slate-400"}`}>
                  <Check className={`h-3 w-3 ${hasSpecial ? "text-emerald-600" : "text-slate-300"}`} />
                  <span>Contains special character</span>
                </span>
              </div>
            )}
          </div>

          {/* Confirm New Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Confirm New Password <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password..."
                required
                minLength={6}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-xs sm:text-sm text-slate-900 bg-slate-50/50 focus:border-blue-600 focus:bg-white focus:outline-none transition-all pr-11"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(!showConfirm)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer transition-colors"
                aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {confirmPassword.length > 0 && (
              <p className={`mt-1.5 text-[11px] font-semibold ${passwordsMatch ? "text-emerald-600" : "text-rose-600"}`}>
                {passwordsMatch ? "✓ Passwords match" : "✕ Passwords do not match"}
              </p>
            )}
          </div>

          {/* Security Notice Card */}
          <div className="rounded-2xl bg-blue-50/70 border border-blue-100 p-3.5 flex items-start gap-3 text-xs text-blue-900">
            <Mail className="h-4 w-4 shrink-0 mt-0.5 text-blue-600" />
            <p className="leading-relaxed">
              For enhanced account security, clicking <strong>&quot;Send OTP to Gmail&quot;</strong> will verify your current password and email a single-use 6-digit verification code to your registered Gmail address.
            </p>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting || !passwordsMatch || !hasMinLength}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying & Sending OTP...</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>Send OTP to Gmail</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* STEP 2: OTP VERIFICATION */
        <form onSubmit={handleVerifyOtp} className="space-y-6">
          {/* Target Email Banner */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 text-center">
            <p className="text-xs text-slate-500">
              Enter the 6-digit code sent to your registered Gmail:
            </p>
            <p className="text-sm font-bold text-slate-900 mt-1 flex items-center justify-center gap-1.5">
              <Mail className="h-4 w-4 text-blue-600" />
              <span>{targetEmail}</span>
            </p>
          </div>

          {/* 6 Digit Input Boxes */}
          <div>
            <label className="block text-center text-xs font-bold text-slate-700 mb-3">
              Enter 6-Digit Verification Code
            </label>
            <div className="flex justify-center items-center gap-2 sm:gap-3" onPaste={handlePaste}>
              {otpValues.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpInputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-11 h-13 sm:w-13 sm:h-15 text-center text-xl sm:text-2xl font-black text-slate-900 bg-slate-50 border-2 border-slate-200 rounded-2xl focus:border-blue-600 focus:bg-white focus:outline-none transition-all shadow-xs"
                />
              ))}
            </div>
          </div>

          {/* Expiry and Resend Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              <span>Code expires in <strong>5 minutes</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || isResending}
                className="inline-flex items-center gap-1.5 font-bold text-blue-600 hover:text-blue-700 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                <RotateCcw className={`h-3.5 w-3.5 ${isResending ? "animate-spin" : ""}`} />
                <span>
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : "Resend OTP"}
                </span>
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting || otpValues.join("").length !== 6}
              className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying & Updating...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  <span>Verify & Change Password</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("form");
                setError(null);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-5 py-3 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
