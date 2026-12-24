"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { 
  Trash2, 
  AlertTriangle, 
  ShieldAlert, 
  Lock, 
  Loader2, 
  CheckCircle2,
  FileText
} from "lucide-react";
import { deleteAccount } from "@/services/accountService";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";

export default function DeleteAccountView() {
  const [password, setPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { logout } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();

  const isConfirmed = confirmText === "DELETE";

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      setError("Account password is required to verify identity.");
      return;
    }

    if (!isConfirmed) {
      setError("Please type 'DELETE' exactly into the confirmation field.");
      return;
    }

    if (!confirm("Are you absolutely sure you want to deactivate and schedule your account for deletion? This action cannot be reversed.")) {
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await deleteAccount({
        password,
        confirmationText: confirmText,
      });

      if (res.success) {
        showToast(
          "Account Deactivated",
          res.message || "Your account has been deactivated and scheduled for deletion.",
          "info"
        );
        await logout();
        router.push("/");
      } else {
        const msg = res.message || "Account deletion rejected.";
        setError(msg);
        showToast("Error", msg, "warning");
      }
    } catch {
      const msg = "Unable to process account deletion request. Please try again.";
      setError(msg);
      showToast("Error", msg, "warning");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-terracotta/40 p-6 sm:p-8 shadow-xs max-w-2xl animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3 pb-5 border-b border-natural-beige mb-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-terracotta/15 text-terracotta">
          <Trash2 className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-coffee-brown">
            Deactivate & Request Account Deletion
          </h2>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            Permanently close your customer account and revoke authentication access.
          </p>
        </div>
      </div>

      {/* Warning Notice Card */}
      <div className="rounded-2xl bg-terracotta/10 border border-terracotta/30 p-5 mb-6 text-xs text-coffee-brown space-y-2.5">
        <div className="flex items-center gap-2 font-bold text-terracotta text-sm">
          <ShieldAlert className="h-4.5 w-4.5 shrink-0" />
          <span>Important Notice Regarding Your Account & Orders</span>
        </div>
        <p className="leading-relaxed text-coffee-brown/85">
          Requesting account deletion will instantly deactivate your credentials, invalidate all active login sessions, and remove access to saved addresses and wishlist items.
        </p>

        <div className="mt-3 pt-3 border-t border-terracotta/20 flex items-start gap-2 text-[11px] text-coffee-brown/80">
          <FileText className="h-4 w-4 text-terracotta shrink-0 mt-0.5" />
          <span>
            <strong>Statutory Record Retention:</strong> In compliance with Indian commercial taxation laws and product warranty obligations, past invoice records and financial transaction histories cannot be silently destroyed and will be securely retained for statutory auditing.
          </span>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-6 rounded-2xl bg-terracotta/15 border border-terracotta/40 p-4 text-xs font-semibold text-terracotta">
          {error}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleDelete} className="space-y-5">
        {/* Step 1: Confirmation text */}
        <div>
          <label className="block text-xs font-bold text-coffee-brown mb-1.5">
            Type <strong className="text-terracotta font-black">DELETE</strong> to confirm:
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type DELETE..."
            required
            className="w-full rounded-2xl border border-natural-beige px-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-terracotta focus:bg-white focus:outline-none transition-colors"
          />
        </div>

        {/* Step 2: Password verification */}
        <div>
          <label className="block text-xs font-bold text-coffee-brown mb-1.5">
            Verify Your Current Account Password:
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password..."
              required
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-terracotta focus:bg-white focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting || !isConfirmed || !password}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-terracotta hover:bg-terracotta-dark text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing Deletion...</span>
              </>
            ) : (
              <>
                <Trash2 className="h-4 w-4" />
                <span>Permanently Deactivate My Account</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
