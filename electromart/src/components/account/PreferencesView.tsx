"use client";

import React, { useState, useEffect } from "react";
import { Bell, Mail, Truck, Package, ShieldCheck, Loader2 } from "lucide-react";
import { UserPreferences } from "@/types/user.types";
import { getPreferences, updatePreferences } from "@/services/accountService";
import { useToast } from "@/components/common/Toast";

interface PreferencesViewProps {
  initialPreferences?: UserPreferences;
}

export default function PreferencesView({ initialPreferences }: PreferencesViewProps) {
  const [promotionalEmails, setPromotionalEmails] = useState(
    initialPreferences?.promotionalEmails ?? true
  );
  const [orderUpdates, setOrderUpdates] = useState(
    initialPreferences?.orderUpdates ?? true
  );
  const [deliveryNotifications, setDeliveryNotifications] = useState(
    initialPreferences?.deliveryNotifications ?? true
  );
  const [newsletter, setNewsletter] = useState(
    initialPreferences?.newsletter ?? true
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    let isMounted = true;
    const timerId = setTimeout(() => {
      setIsLoading(true);

      getPreferences()
        .then((res) => {
          if (!isMounted) return;
          if (res.success && res.preferences) {
            if (res.preferences.promotionalEmails !== undefined) setPromotionalEmails(res.preferences.promotionalEmails);
            if (res.preferences.orderUpdates !== undefined) setOrderUpdates(res.preferences.orderUpdates);
            if (res.preferences.deliveryNotifications !== undefined) setDeliveryNotifications(res.preferences.deliveryNotifications);
            if (res.preferences.newsletter !== undefined) setNewsletter(res.preferences.newsletter);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(timerId);
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await updatePreferences({
        promotionalEmails,
        orderUpdates,
        deliveryNotifications,
        newsletter,
      });

      if (res.success) {
        showToast(
          "Preferences Saved",
          "Your communication preferences have been updated.",
          "success"
        );
      } else {
        showToast("Error", res.message || "Failed to update preferences.", "warning");
      }
    } catch {
      showToast("Error", "Could not save preferences.", "warning");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-3xl bg-white border border-natural-beige p-12 text-center shadow-xs">
        <Loader2 className="h-6 w-6 animate-spin text-olive-green mx-auto mb-2" />
        <p className="text-xs text-coffee-brown/70 font-semibold">Loading preferences...</p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs max-w-2xl animate-fadeIn">
      <div className="flex items-center gap-3 pb-5 border-b border-natural-beige mb-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-olive-green/10 text-olive-green">
          <Bell className="h-5 w-5" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-coffee-brown">
            Notifications & Communication Preferences
          </h2>
          <p className="text-xs text-coffee-brown/60 mt-0.5">
            Choose what alerts and marketing updates you wish to receive from ElectroMart.
          </p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Preference 1: Promotional Emails */}
        <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-olive-green mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-coffee-brown">
                Promotional Offers & Price Drops
              </h3>
              <p className="text-[11px] sm:text-xs text-coffee-brown/70 mt-0.5 leading-relaxed">
                Receive notifications when items in your wishlist go on discount or during seasonal holiday sales.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={promotionalEmails}
              onChange={(e) => setPromotionalEmails(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-natural-beige peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-olive-green" />
          </label>
        </div>

        {/* Preference 2: Order Status Updates */}
        <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-start gap-3">
            <Package className="h-5 w-5 text-olive-green mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-coffee-brown">
                Order Processing & Invoicing Updates
              </h3>
              <p className="text-[11px] sm:text-xs text-coffee-brown/70 mt-0.5 leading-relaxed">
                Receive real-time transactional confirmations, payment receipts, and processing milestones.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={orderUpdates}
              onChange={(e) => setOrderUpdates(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-natural-beige peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-olive-green" />
          </label>
        </div>

        {/* Preference 3: Delivery Notifications */}
        <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-start gap-3">
            <Truck className="h-5 w-5 text-olive-green mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-coffee-brown">
                Out for Delivery & Courier Alerts
              </h3>
              <p className="text-[11px] sm:text-xs text-coffee-brown/70 mt-0.5 leading-relaxed">
                Receive SMS and dispatch tracking notifications when your package is in transit and out for delivery.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={deliveryNotifications}
              onChange={(e) => setDeliveryNotifications(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-natural-beige peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-olive-green" />
          </label>
        </div>

        {/* Preference 4: Newsletter Subscription Status */}
        <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-warm-ivory/40 border border-natural-beige/70">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-olive-green mt-0.5 shrink-0" />
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-coffee-brown">
                ElectroMart Insiders Newsletter
              </h3>
              <p className="text-[11px] sm:text-xs text-coffee-brown/70 mt-0.5 leading-relaxed">
                Curated electronics reviews, tech buying guides, and exclusive member discounts. Uncheck to opt out.
              </p>
            </div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
            <input
              type="checkbox"
              checked={newsletter}
              onChange={(e) => setNewsletter(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-natural-beige peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-olive-green" />
          </label>
        </div>

        <div className="pt-3">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-white px-7 py-3 text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
