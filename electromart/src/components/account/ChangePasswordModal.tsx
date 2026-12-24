"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Lock, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Check, 
  AlertCircle, 
  Loader2, 
  X, 
  Mail, 
  ArrowLeft, 
  RotateCcw,
  Clock,
  CheckCircle2
} from "lucide-react";
import { 
  requestPasswordChangeOtp, 
  resendPasswordChangeOtp, 
  verifyPasswordChangeOtp 
} from "@/services/accountService";
import { useToast } from "@/components/common/Toast";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const [step, setStep] = useState<"form" | "otp">("form");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [targetEmail, setTargetEmail] = useState("");
  const [otpValues, setOtpValues] = useState<string[]>(["", "", "", "", "", ""]);
  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const { showToast } = useToast();

  // Escape key handler
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Reset form when modal opens
  useEffect(() => {
    if (!isOpen) return;
    const timerId = setTimeout(() => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setOtpValues(["", "", "", "", "", ""]);
      setError(null);
      setSuccess(null);
      setStep("form");
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setCooldown(0);
    }, 0);
    return () => clearTimeout(timerId);
  }, [isOpen]);

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  // Focus first OTP field on transition
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  if (!isOpen) return null;

  // Validation metrics
  const hasMinLength = newPassword.length >= 6;
  const hasNumber = /\d/.test(newPassword);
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
      const msg = "Unable to reach server. Please try again later.";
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

  // Step 3: Verify OTP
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
        showToast("Password Updated", "Your password has been changed securely.", "success");
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        const msg = res.message || "Failed to update password.";
        setError(msg);
        showToast("Error", msg, "warning");
      }
    } catch {
      const msg = "Unable to reach server. Please try again later.";
      setError(msg);
      showToast("Network Error", msg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
      {/* Backdrop click */}
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative w-full max-w-md rounded-3xl bg-[#14171d] border border-zinc-800 p-6 sm:p-7 shadow-2xl z-10 text-zinc-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800/80 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
              {step === "form" ? <Lock className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {step === "form" ? "Change Password" : "Verify Gmail OTP"}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {step === "form" ? "Update login credentials with Gmail OTP" : `Code dispatched to ${targetEmail}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Feedback Messages */}
        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 flex items-start gap-2.5 text-xs text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        {step === "form" ? (
          <form onSubmit={handleRequestOtp} className="space-y-4 text-xs">
            {/* Current Password */}
            <div>
              <label className="block font-bold text-zinc-300 mb-1.5">
                Current Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showCurrent ? "text" : "password"}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password..."
                  required
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/90 pl-3.5 pr-10 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
                  aria-label={showCurrent ? "Hide current password" : "Show current password"}
                >
                  {showCurrent ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block font-bold text-zinc-300 mb-1.5">
                New Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters..."
                  required
                  minLength={6}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/90 pl-3.5 pr-10 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
                  aria-label={showNew ? "Hide new password" : "Show new password"}
                >
                  {showNew ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>

              {/* Password checklist */}
              {newPassword.length > 0 && (
                <div className="mt-2 flex items-center gap-4 text-[11px]">
                  <span className={`flex items-center gap-1 ${hasMinLength ? "text-emerald-400" : "text-zinc-500"}`}>
                    <Check className="h-3 w-3" />
                    <span>6+ characters</span>
                  </span>
                  <span className={`flex items-center gap-1 ${hasNumber ? "text-emerald-400" : "text-zinc-500"}`}>
                    <Check className="h-3 w-3" />
                    <span>Includes number</span>
                  </span>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block font-bold text-zinc-300 mb-1.5">
                Confirm New Password <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password..."
                  required
                  minLength={6}
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900/90 pl-3.5 pr-10 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 cursor-pointer"
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirm ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>

              {confirmPassword.length > 0 && (
                <p className={`mt-1 text-[11px] font-semibold ${passwordsMatch ? "text-emerald-400" : "text-rose-400"}`}>
                  {passwordsMatch ? "✓ Passwords match" : "✕ Passwords do not match"}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !passwordsMatch || !hasMinLength}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-blue-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending OTP...</span>
                  </>
                ) : (
                  <>
                    <Mail className="h-3.5 w-3.5" />
                    <span>Send OTP to Gmail</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* STEP 2: OTP VERIFICATION IN MODAL */
          <form onSubmit={handleVerifyOtp} className="space-y-4 text-xs">
            <div className="rounded-xl bg-zinc-900/90 border border-zinc-800 p-3 text-center">
              <p className="text-[11px] text-zinc-400">
                Code sent to: <span className="font-semibold text-white">{targetEmail}</span>
              </p>
            </div>

            <div>
              <label className="block text-center text-[11px] font-bold text-zinc-300 mb-2.5">
                Enter 6-Digit Verification Code
              </label>
              <div className="flex justify-center items-center gap-2" onPaste={handlePaste}>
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
                    className="w-10 h-12 text-center text-xl font-bold text-white bg-zinc-900 border border-zinc-700 rounded-xl focus:border-blue-500 focus:outline-none transition-all"
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-400" />
                <span>Expires in 5 min</span>
              </span>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={cooldown > 0 || isResending}
                className="font-bold text-blue-400 hover:text-blue-300 disabled:text-zinc-600 disabled:cursor-not-allowed cursor-pointer transition-colors inline-flex items-center gap-1"
              >
                <RotateCcw className={`h-3 w-3 ${isResending ? "animate-spin" : ""}`} />
                <span>{cooldown > 0 ? `${cooldown}s` : "Resend OTP"}</span>
              </button>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>Back</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting || otpValues.join("").length !== 6}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 text-xs font-bold transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-blue-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Verify & Update</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
