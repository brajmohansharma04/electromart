"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Lock, 
  KeyRound, 
  Calendar, 
  LogOut, 
  Loader2,
  Smartphone,
  Mail,
  Shield
} from "lucide-react";
import { SecurityInfo, getSecurityInfo } from "@/services/accountService";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";
import { AccountTabKey } from "./AccountNav";

interface SecurityViewProps {
  onNavigateTab: (tab: AccountTabKey) => void;
}

export default function SecurityView({ onNavigateTab }: SecurityViewProps) {
  const [security, setSecurity] = useState<SecurityInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;
    getSecurityInfo()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && res.security) {
          setSecurity(res.security);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    await logout();
    showToast("Signed Out", "You have been logged out securely.", "info");
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center shadow-xs">
        <Loader2 className="h-6 w-6 animate-spin text-olive-green mx-auto mb-2" />
        <p className="text-xs text-coffee-brown/70 font-semibold">Loading security status...</p>
      </div>
    );
  }

  const memberSinceFormatted = security?.memberSince
    ? new Date(security.memberSince).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Verified Member";

  const passwordChangedFormatted = security?.passwordChangedAt
    ? new Date(security.passwordChangedAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Recently active";

  return (
    <div className="space-y-6 max-w-2xl animate-fadeIn">
      {/* 1. Security Overview Status Card */}
      <div className="rounded-3xl bg-linear-to-r from-coffee-brown via-[#332a22] to-coffee-dark text-warm-ivory border border-coffee-light p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-white">
                Account Security Status: {security?.accountStatus || "Active"}
              </h2>
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>
            <p className="text-xs text-warm-ivory/80 mt-0.5">
              Protected by encrypted sessions, salted bcrypt hashing, and authenticated cookies.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Security Checkpoints */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-coffee-brown/50 mb-2">
          Security Checkpoints
        </h3>

        {/* Email Verification */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-center gap-3">
            <Mail className="h-5 w-5 text-olive-green" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-coffee-brown block">
                Email Authentication
              </span>
              <span className="text-[11px] text-coffee-brown/70">{security?.email}</span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5">
            <CheckCircle2 className="h-3 w-3" />
            <span>Verified</span>
          </span>
        </div>

        {/* Mobile Verification */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-olive-green" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-coffee-brown block">
                Mobile Number Status
              </span>
              <span className="text-[11px] text-coffee-brown/70">
                {security?.phone || "No phone linked"}
              </span>
            </div>
          </div>
          {security?.isPhoneVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5">
              <CheckCircle2 className="h-3 w-3" />
              <span>Verified</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onNavigateTab("contact")}
              className="text-xs font-bold text-terracotta hover:underline cursor-pointer"
            >
              Verify Now
            </button>
          )}
        </div>

        {/* Password History */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-center gap-3">
            <KeyRound className="h-5 w-5 text-olive-green" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-coffee-brown block">
                Password Last Updated
              </span>
              <span className="text-[11px] text-coffee-brown/70">{passwordChangedFormatted}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("password")}
            className="text-xs font-bold text-olive-green hover:underline cursor-pointer"
          >
            Change
          </button>
        </div>

        {/* Member Since */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-center gap-3">
            <Calendar className="h-5 w-5 text-olive-green" />
            <div>
              <span className="text-xs sm:text-sm font-bold text-coffee-brown block">
                Account Creation Date
              </span>
              <span className="text-[11px] text-coffee-brown/70">{memberSinceFormatted}</span>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-coffee-brown/50">ElectroMart Member</span>
        </div>
      </div>

      {/* 3. Session Control */}
      <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-coffee-brown">Session & Sign Out</h3>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            Signing out will invalidate your session on this browser device.
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta/10 hover:bg-terracotta/20 text-terracotta border border-terracotta/30 px-5 py-2.5 text-xs font-bold transition-all cursor-pointer self-start sm:self-auto active:scale-95"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out Now</span>
        </button>
      </div>
    </div>
  );
}
