"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { 
  Mail, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  ArrowLeft, 
  RotateCcw,
  ShieldCheck,
  Store
} from "lucide-react";
import { useToast } from "@/components/common/Toast";
import { API_BASE_URL } from "@/config/api";

export default function UnsubscribeView() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [isPreview, setIsPreview] = useState(false);
  const [status, setStatus] = useState<"idle" | "unsubscribed" | "resubscribed" | "error">("idle");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const timerId = setTimeout(() => {
      const qEmail = searchParams.get("email");
      const qToken = searchParams.get("token");
      const qPreview = searchParams.get("preview") === "true";

      if (qPreview) setIsPreview(true);
      if (qEmail) setEmail(qEmail.trim());
      if (qToken) setToken(qToken.trim());

      if (!qPreview && (!qEmail || !qToken)) {
        setStatus("error");
        setErrorMessage("Invalid or incomplete unsubscribe link. Please ensure you clicked the full link from your email.");
      }
    }, 0);
    return () => clearTimeout(timerId);
  }, [searchParams]);

  const handleUnsubscribe = async () => {
    if (isPreview) {
      showToast("Preview Mode", "This is an admin preview test. Real unsubscribes occur from live emails.", "info");
      setStatus("unsubscribed");
      return;
    }

    if (!email || !token) {
      setStatus("error");
      setErrorMessage("Missing email or security token.");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus("unsubscribed");
        showToast("Unsubscribed", "You have been unsubscribed from ElectroMart promotional communications.", "info");
      } else {
        setStatus("error");
        setErrorMessage(data.message || "Failed to process unsubscribe request.");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Unable to connect to server. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResubscribe = async () => {
    if (isPreview) {
      setStatus("resubscribed");
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch(`${API_BASE_URL}/api/newsletter/resubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setStatus("resubscribed");
        showToast("Resubscribed", "Welcome back! Your promotional email subscription is active.", "success");
      } else {
        setStatus("error");
        setErrorMessage(data.message || "Failed to reactivate subscription.");
      }
    } catch {
      setStatus("error");
      setErrorMessage("Network error: Could not reactivate subscription.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-sm text-center">
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-warm-ivory text-olive-green mb-4 border border-natural-beige/60">
        <Mail className="h-6 w-6" />
      </div>

      <h1 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
        ElectroMart Newsletter
      </h1>

      {isPreview && (
        <div className="mt-2 mb-4 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full inline-block text-[11px] font-bold text-amber-800">
          Admin Preview Mode
        </div>
      )}

      {/* IDLE STATE: PROMPT CONFIRMATION */}
      {status === "idle" && (
        <div className="mt-3">
          <p className="text-xs text-coffee-brown/75 leading-relaxed">
            Are you sure you want to unsubscribe <strong>{email || "your email address"}</strong> from ElectroMart promotional discounts and flash sale alerts?
          </p>

          <div className="mt-6 space-y-3">
            <button
              onClick={handleUnsubscribe}
              disabled={isLoading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta hover:bg-terracotta/90 disabled:opacity-50 text-pure-white py-3 px-4 font-bold text-xs shadow-sm transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>Confirm Unsubscribe</span>
              )}
            </button>

            <Link
              href="/"
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-natural-beige hover:bg-warm-ivory/50 text-coffee-brown py-2.5 px-4 font-semibold text-xs transition-all"
            >
              <span>Keep My Subscription & Return to Shop</span>
            </Link>
          </div>
        </div>
      )}

      {/* UNSUBSCRIBED STATE */}
      {status === "unsubscribed" && (
        <div className="mt-4 animate-fadeIn">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-olive-green/10 text-olive-green">
            <CheckCircle2 className="h-6 w-6" />
          </div>

          <h2 className="text-lg font-bold text-coffee-brown">
            Unsubscribed Successfully
          </h2>

          <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed">
            <strong>{email}</strong> has been removed from our marketing mailing list. You will no longer receive promotional emails from ElectroMart.
          </p>

          <div className="mt-6 pt-4 border-t border-natural-beige/60 space-y-3">
            <button
              onClick={handleResubscribe}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-olive-green hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Unsubscribed by mistake? Resubscribe</span>
            </button>

            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-coffee-brown hover:text-olive-green transition-colors mt-2"
              >
                <Store className="h-3.5 w-3.5" />
                <span>Return to ElectroMart Storefront</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* RESUBSCRIBED STATE */}
      {status === "resubscribed" && (
        <div className="mt-4 animate-fadeIn">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-olive-green/10 text-olive-green">
            <ShieldCheck className="h-6 w-6" />
          </div>

          <h2 className="text-lg font-bold text-coffee-brown">
            Welcome Back!
          </h2>

          <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed">
            Your subscription has been successfully reactivated for <strong>{email}</strong>. You will receive our next exclusive catalog offers and deals.
          </p>

          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white py-3 px-6 font-bold text-xs shadow-sm transition-all"
            >
              <Store className="h-4 w-4" />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>
      )}

      {/* ERROR STATE */}
      {status === "error" && (
        <div className="mt-4 animate-fadeIn">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-terracotta/10 text-terracotta">
            <AlertCircle className="h-6 w-6" />
          </div>

          <h2 className="text-lg font-bold text-terracotta">
            Invalid Link
          </h2>

          <p className="mt-2 text-xs text-coffee-brown/70 leading-relaxed">
            {errorMessage || "The unsubscribe link could not be verified. It may have expired or was incorrectly copied."}
          </p>

          <div className="mt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-coffee-brown hover:text-olive-green"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Return to Homepage</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
