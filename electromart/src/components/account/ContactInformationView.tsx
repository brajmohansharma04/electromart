"use client";

import React, { useState } from "react";
import { 
  Mail, 
  Phone, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Send, 
  KeyRound, 
  Loader2, 
  RefreshCw 
} from "lucide-react";
import { UserProfile } from "@/types/user.types";
import { 
  requestPhoneOtp, 
  verifyPhoneOtp, 
  requestEmailOtp, 
  verifyEmailOtp 
} from "@/services/accountService";
import { useToast } from "@/components/common/Toast";

interface ContactInformationViewProps {
  user: UserProfile;
  onUserUpdated: (user: UserProfile) => void;
}

export default function ContactInformationView({
  user,
  onUserUpdated,
}: ContactInformationViewProps) {
  // Mobile verification state
  const [isUpdatingPhone, setIsUpdatingPhone] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [isPhoneLoading, setIsPhoneLoading] = useState(false);
  const [phoneDemoCode, setPhoneDemoCode] = useState<string | null>(null);

  // Email verification state
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [emailDemoCode, setEmailDemoCode] = useState<string | null>(null);

  const { showToast } = useToast();

  // --- Handlers for Phone ---
  const handleRequestPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhone.trim() || newPhone.replace(/\D/g, "").length < 10) {
      showToast("Invalid Number", "Please enter a valid 10-digit phone number.", "warning");
      return;
    }

    setIsPhoneLoading(true);
    try {
      const res = await requestPhoneOtp(newPhone.trim());
      if (res.success) {
        setPhoneOtpSent(true);
        if (res.demoOtp) setPhoneDemoCode(res.demoOtp);
        showToast("Code Dispatched", res.message || "Verification code sent.", "info");
      } else {
        showToast("Error", res.message || "Failed to send verification code.", "warning");
      }
    } catch {
      showToast("Error", "Could not request code. Try again.", "warning");
    } finally {
      setIsPhoneLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneOtp.trim() || phoneOtp.trim().length !== 6) {
      showToast("Invalid Code", "Please enter the 6-digit verification code.", "warning");
      return;
    }

    setIsPhoneLoading(true);
    try {
      const res = await verifyPhoneOtp(phoneOtp.trim());
      if (res.success && res.user) {
        onUserUpdated(res.user);
        showToast("Phone Verified", "Mobile number updated and verified successfully!", "success");
        setIsUpdatingPhone(false);
        setPhoneOtpSent(false);
        setNewPhone("");
        setPhoneOtp("");
      } else {
        showToast("Verification Failed", res.message || "Incorrect code.", "warning");
      }
    } catch {
      showToast("Error", "Verification failed.", "warning");
    } finally {
      setIsPhoneLoading(false);
    }
  };

  // --- Handlers for Email ---
  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      showToast("Invalid Email", "Please enter a valid email address.", "warning");
      return;
    }

    setIsEmailLoading(true);
    try {
      const res = await requestEmailOtp(cleanEmail);
      if (res.success) {
        setEmailOtpSent(true);
        if (res.demoOtp) setEmailDemoCode(res.demoOtp);
        showToast("Code Sent", res.message || "Verification code sent to new email.", "info");
      } else {
        showToast("Error", res.message || "Failed to send code.", "warning");
      }
    } catch {
      showToast("Error", "Could not request code. Try again.", "warning");
    } finally {
      setIsEmailLoading(false);
    }
  };

  const handleVerifyEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailOtp.trim() || emailOtp.trim().length !== 6) {
      showToast("Invalid Code", "Please enter the 6-digit code.", "warning");
      return;
    }

    setIsEmailLoading(true);
    try {
      const res = await verifyEmailOtp(emailOtp.trim());
      if (res.success && res.user) {
        onUserUpdated(res.user);
        showToast("Email Verified", "Email updated and verified successfully!", "success");
        setIsUpdatingEmail(false);
        setEmailOtpSent(false);
        setNewEmail("");
        setEmailOtp("");
      } else {
        showToast("Verification Failed", res.message || "Incorrect code.", "warning");
      }
    } catch {
      showToast("Error", "Verification failed.", "warning");
    } finally {
      setIsEmailLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl animate-fadeIn">
      {/* 1. Email Address Card */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-natural-beige mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-coffee-brown">
                Registered Email Address
              </h2>
              <p className="text-xs text-coffee-brown/60">
                Used for account sign in, invoice receipts, and order tracking.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5">
            <CheckCircle2 className="h-3 w-3" />
            <span>Verified</span>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/80">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-coffee-brown/50 block">
              Active Registered Email
            </span>
            <span className="text-sm font-extrabold text-coffee-brown">
              {user.email}
            </span>
          </div>

          {!isUpdatingEmail && (
            <button
              type="button"
              onClick={() => {
                setIsUpdatingEmail(true);
                setEmailOtpSent(false);
              }}
              className="rounded-xl border border-natural-beige bg-white hover:bg-natural-beige/40 px-4 py-2 text-xs font-bold text-coffee-brown transition-colors cursor-pointer self-start sm:self-auto"
            >
              Update Email
            </button>
          )}
        </div>

        {/* Update Email Form with OTP Verification */}
        {isUpdatingEmail && (
          <div className="mt-5 p-5 rounded-2xl bg-white border border-olive-green/40 shadow-xs space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-coffee-brown uppercase tracking-wider">
                Step {emailOtpSent ? "2: Enter Security Code" : "1: Enter New Email Address"}
              </h3>
              <button
                type="button"
                onClick={() => setIsUpdatingEmail(false)}
                className="text-xs text-coffee-brown/50 hover:text-coffee-brown cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {!emailOtpSent ? (
              <form onSubmit={handleRequestEmailOtp} className="space-y-3">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="Enter new email address..."
                  required
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isEmailLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-white px-5 py-2.5 text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isEmailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>Send Verification Code</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyEmailOtp} className="space-y-3">
                <p className="text-xs text-coffee-brown/70">
                  Enter the 6-digit code sent to <strong className="text-coffee-brown">{newEmail}</strong>.
                </p>
                {emailDemoCode && (
                  <p className="text-[11px] font-mono text-terracotta bg-terracotta/10 px-2.5 py-1 rounded-lg inline-block">
                    Demo Code: {emailDemoCode}
                  </p>
                )}
                <input
                  type="text"
                  maxLength={6}
                  value={emailOtp}
                  onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code..."
                  required
                  className="w-full sm:w-48 text-center tracking-widest font-mono text-sm rounded-xl border border-natural-beige px-3.5 py-2.5 text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isEmailLoading || emailOtp.length !== 6}
                    className="inline-flex items-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {isEmailLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    <span>Confirm & Update Email</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* 2. Registered Mobile Card */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-natural-beige mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta/10 text-terracotta">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-coffee-brown">
                Registered Mobile Number
              </h2>
              <p className="text-xs text-coffee-brown/60">
                Used for instant dispatch SMS and delivery partner coordination.
              </p>
            </div>
          </div>

          {user.isPhoneVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5">
              <CheckCircle2 className="h-3 w-3" />
              <span>Verified</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-0.5">
              <AlertCircle className="h-3 w-3" />
              <span>Verification Pending</span>
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/80">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-coffee-brown/50 block">
              Active Mobile Number
            </span>
            <span className="text-sm font-extrabold text-coffee-brown">
              {user.phone || "No mobile number linked yet"}
            </span>
          </div>

          {!isUpdatingPhone && (
            <button
              type="button"
              onClick={() => {
                setIsUpdatingPhone(true);
                setPhoneOtpSent(false);
              }}
              className="rounded-xl border border-natural-beige bg-white hover:bg-natural-beige/40 px-4 py-2 text-xs font-bold text-coffee-brown transition-colors cursor-pointer self-start sm:self-auto"
            >
              {user.phone ? "Change Mobile" : "Link Mobile"}
            </button>
          )}
        </div>

        {/* Update Phone Form with OTP Verification */}
        {isUpdatingPhone && (
          <div className="mt-5 p-5 rounded-2xl bg-white border border-terracotta/40 shadow-xs space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-coffee-brown uppercase tracking-wider">
                Step {phoneOtpSent ? "2: Enter SMS OTP" : "1: Enter Mobile Number"}
              </h3>
              <button
                type="button"
                onClick={() => setIsUpdatingPhone(false)}
                className="text-xs text-coffee-brown/50 hover:text-coffee-brown cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {!phoneOtpSent ? (
              <form onSubmit={handleRequestPhoneOtp} className="space-y-3">
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  required
                  className="w-full rounded-xl border border-natural-beige px-3.5 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-terracotta focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isPhoneLoading}
                  className="inline-flex items-center gap-2 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white px-5 py-2.5 text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isPhoneLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>Send SMS Code</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
                <p className="text-xs text-coffee-brown/70">
                  Enter the 6-digit code sent to <strong className="text-coffee-brown">{newPhone}</strong>.
                </p>
                {phoneDemoCode && (
                  <p className="text-[11px] font-mono text-terracotta bg-terracotta/10 px-2.5 py-1 rounded-lg inline-block">
                    Demo Code: {phoneDemoCode}
                  </p>
                )}
                <input
                  type="text"
                  maxLength={6}
                  value={phoneOtp}
                  onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit code..."
                  required
                  className="w-full sm:w-48 text-center tracking-widest font-mono text-sm rounded-xl border border-natural-beige px-3.5 py-2.5 text-coffee-brown bg-warm-ivory/30 focus:border-terracotta focus:bg-white focus:outline-none"
                />
                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={isPhoneLoading || phoneOtp.length !== 6}
                    className="inline-flex items-center gap-2 rounded-xl bg-terracotta hover:bg-terracotta-dark text-white px-5 py-2 text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {isPhoneLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                    <span>Confirm & Update Mobile</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
