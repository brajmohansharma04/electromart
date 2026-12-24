"use client";

import React, { useState } from "react";
import { User, Phone, Image as ImageIcon, CheckCircle2, AlertCircle, Loader2, Sparkles } from "lucide-react";
import { UserProfile } from "@/types/user.types";
import { useAuth } from "@/providers/AuthProvider";
import { useToast } from "@/components/common/Toast";

interface PersonalInformationViewProps {
  user: UserProfile;
}

const presetAvatars = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80",
];

export default function PersonalInformationView({ user }: PersonalInformationViewProps) {
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { updateProfile } = useAuth();
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    if (!cleanName || cleanName.length < 2) {
      setError("Full name must be at least 2 characters long.");
      return;
    }

    if (phone && phone.replace(/\D/g, "").length > 0 && phone.replace(/\D/g, "").length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await updateProfile({
        name: cleanName,
        phone: phone.trim(),
        avatarUrl: avatarUrl.trim(),
      });

      if (res.success) {
        showToast("Profile Updated", "Your personal details have been saved.", "success");
      } else {
        setError(res.message || "Failed to update profile.");
        showToast("Error", res.message || "Failed to update profile.", "warning");
      }
    } catch {
      setError("Unable to update profile. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs max-w-2xl animate-fadeIn">
      {/* Header */}
      <div className="flex items-center gap-3 pb-5 border-b border-natural-beige mb-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-coffee-brown">
            Personal Information
          </h2>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            Update your public name, contact phone, and avatar.
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-6 rounded-2xl bg-terracotta/10 border border-terracotta/30 p-4 flex items-start gap-3 text-xs text-terracotta">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Full Name */}
        <div>
          <label className="block text-xs font-bold text-coffee-brown mb-1.5">
            Full Name <span className="text-terracotta">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Rahul Sharma"
              required
              minLength={2}
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Contact Mobile */}
        <div>
          <label className="block text-xs font-bold text-coffee-brown mb-1.5">
            Mobile Number
          </label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-coffee-brown/40" />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full rounded-2xl border border-natural-beige pl-10 pr-4 py-3 text-xs sm:text-sm text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none transition-colors"
            />
          </div>
          <p className="text-[11px] text-coffee-brown/50 mt-1">
            To verify this number with SMS OTP, visit the Email & Mobile settings tab.
          </p>
        </div>

        {/* Avatar Selection */}
        <div>
          <label className="block text-xs font-bold text-coffee-brown mb-2">
            Choose Profile Picture
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {presetAvatars.map((url, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setAvatarUrl(url)}
                className={`relative h-14 w-14 rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                  avatarUrl === url
                    ? "border-olive-green ring-2 ring-olive-green/40 scale-105"
                    : "border-natural-beige hover:border-coffee-brown/40"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={`Avatar preset ${i + 1}`} className="h-full w-full object-cover" />
                {avatarUrl === url && (
                  <span className="absolute inset-0 bg-olive-green/20 flex items-center justify-center text-white">
                    <CheckCircle2 className="h-5 w-5 fill-olive-green text-white" />
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="mt-3">
            <input
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="Or paste custom image URL..."
              className="w-full rounded-2xl border border-natural-beige px-4 py-2.5 text-xs text-coffee-brown bg-warm-ivory/30 focus:border-olive-green focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Save Changes</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
