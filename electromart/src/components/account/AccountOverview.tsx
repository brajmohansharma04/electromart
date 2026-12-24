"use client";

import React from "react";
import Link from "next/link";
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Package, 
  Heart, 
  ShieldCheck, 
  Calendar, 
  ArrowRight, 
  Edit3, 
  Lock,
  Sparkles,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { UserProfile } from "@/types/user.types";
import { Order } from "@/types/order.types";
import { AccountTabKey } from "./AccountNav";

interface AccountOverviewProps {
  user: UserProfile;
  orders: Order[];
  wishlistCount: number;
  onNavigateTab: (tab: AccountTabKey) => void;
}

export default function AccountOverview({
  user,
  orders,
  wishlistCount,
  onNavigateTab,
}: AccountOverviewProps) {
  const defaultAddress = user.addresses?.find((a) => a.isDefault) || user.addresses?.[0];

  // Calculate profile completion score
  let completedItems = 0;
  const totalItems = 5;
  if (user.name && user.name.trim().length >= 2) completedItems++;
  if (user.phone && user.phone.trim().length >= 10) completedItems++;
  if (user.isEmailVerified) completedItems++;
  if (user.addresses && user.addresses.length > 0) completedItems++;
  if (user.avatarUrl && user.avatarUrl.trim().length > 0) completedItems++;
  const completionPercentage = Math.round((completedItems / totalItems) * 100);

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", { month: "long", year: "numeric" })
    : "Verified Member";

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "EM";

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* 1. Profile Hero Card */}
      <div className="rounded-3xl bg-linear-to-r from-coffee-brown via-[#332a22] to-coffee-dark text-warm-ivory border border-coffee-light p-6 sm:p-8 shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 h-64 w-64 rounded-full bg-olive-green/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 text-center sm:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {/* Avatar */}
            <div className="relative">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="h-20 w-20 rounded-3xl object-cover border-2 border-sage-green shadow-md"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-olive-green text-pure-white text-2xl font-black shadow-md border-2 border-sage-green">
                  {initials}
                </div>
              )}
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs border-2 border-coffee-brown">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            </div>

            {/* Profile Info */}
            <div>
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  {user.name}
                </h2>
                <span className="rounded-full bg-olive-green/30 border border-olive-green/40 px-2.5 py-0.5 text-[11px] font-bold text-sage-green">
                  {user.role === "admin" ? "Administrator" : "Verified Customer"}
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-warm-ivory/80">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-sage-green" />
                  <span>{user.email}</span>
                </span>
                {user.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-sage-green" />
                    <span>{user.phone}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-sage-green" />
                  <span>Member since {memberSince}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Button */}
          <button
            type="button"
            onClick={() => onNavigateTab("personal")}
            className="inline-flex items-center gap-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-bold text-white transition-all cursor-pointer active:scale-95"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span>Edit Profile</span>
          </button>
        </div>

        {/* Profile Completion Bar */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-warm-ivory/80 font-medium">Profile Completion Status</span>
            <span className="font-bold text-sage-green">{completionPercentage}% Completed</span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-linear-to-r from-olive-green to-sage-green transition-all duration-500"
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Key Metrics Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-5">
        <button
          type="button"
          onClick={() => onNavigateTab("orders")}
          className="rounded-2xl bg-white border border-natural-beige p-5 text-left transition-all duration-200 hover:shadow-md hover:border-olive-green cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-green/10 text-olive-green">
              <Package className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-coffee-brown/40 group-hover:translate-x-1 group-hover:text-olive-green transition-all" />
          </div>
          <div className="text-2xl font-black text-coffee-brown">{orders.length}</div>
          <div className="text-xs font-bold text-coffee-brown/70 mt-0.5">Orders Placed</div>
        </button>

        <Link
          href="/wishlist"
          className="rounded-2xl bg-white border border-natural-beige p-5 text-left transition-all duration-200 hover:shadow-md hover:border-olive-green cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta/10 text-terracotta">
              <Heart className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-coffee-brown/40 group-hover:translate-x-1 group-hover:text-terracotta transition-all" />
          </div>
          <div className="text-2xl font-black text-coffee-brown">{wishlistCount}</div>
          <div className="text-xs font-bold text-coffee-brown/70 mt-0.5">Saved Wishlist</div>
        </Link>

        <button
          type="button"
          onClick={() => onNavigateTab("addresses")}
          className="rounded-2xl bg-white border border-natural-beige p-5 text-left transition-all duration-200 hover:shadow-md hover:border-olive-green cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-green/20 text-olive-green">
              <MapPin className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-coffee-brown/40 group-hover:translate-x-1 group-hover:text-olive-green transition-all" />
          </div>
          <div className="text-2xl font-black text-coffee-brown">
            {user.addresses?.length || 0}
          </div>
          <div className="text-xs font-bold text-coffee-brown/70 mt-0.5">Saved Addresses</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("security")}
          className="rounded-2xl bg-white border border-natural-beige p-5 text-left transition-all duration-200 hover:shadow-md hover:border-olive-green cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <ArrowRight className="h-4 w-4 text-coffee-brown/40 group-hover:translate-x-1 group-hover:text-emerald-600 transition-all" />
          </div>
          <div className="text-2xl font-black text-coffee-brown">Active</div>
          <div className="text-xs font-bold text-coffee-brown/70 mt-0.5">Security Shield</div>
        </button>
      </div>

      {/* 3. Account Highlights Grid: Default Address & Security Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {/* Default Delivery Address Card */}
        <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-olive-green" />
                <h3 className="text-sm font-bold text-coffee-brown">Default Delivery Address</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("addresses")}
                className="text-xs font-bold text-olive-green hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>

            {defaultAddress ? (
              <div className="rounded-2xl bg-warm-ivory/50 p-4 border border-natural-beige/80 text-xs text-coffee-brown/80 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-coffee-brown text-sm">
                    {defaultAddress.fullName}
                  </span>
                  <span className="rounded-md bg-olive-green/10 text-olive-green text-[10px] font-bold px-2 py-0.5">
                    {defaultAddress.type}
                  </span>
                </div>
                <p>{defaultAddress.street}</p>
                <p>
                  {defaultAddress.city}, {defaultAddress.state} – {defaultAddress.pinCode}
                </p>
                <p className="font-semibold text-coffee-brown/70 mt-1">
                  Phone: {defaultAddress.phone}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-warm-ivory/50 p-6 text-center border border-dashed border-natural-beige">
                <p className="text-xs text-coffee-brown/70 mb-3">No delivery address saved yet.</p>
                <button
                  type="button"
                  onClick={() => onNavigateTab("addresses")}
                  className="rounded-xl bg-olive-green text-white px-4 py-2 text-xs font-bold shadow-xs hover:bg-olive-dark transition-colors cursor-pointer"
                >
                  Add Address
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Security & Password Card */}
        <div className="rounded-3xl bg-white border border-natural-beige p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-olive-green" />
                <h3 className="text-sm font-bold text-coffee-brown">Account Security Summary</h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab("security")}
                className="text-xs font-bold text-olive-green hover:underline cursor-pointer"
              >
                Details
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl bg-warm-ivory/40 border border-natural-beige/70">
                <span className="text-coffee-brown/70">Email Verification</span>
                <span className="flex items-center gap-1 font-bold text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Verified</span>
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-warm-ivory/40 border border-natural-beige/70">
                <span className="text-coffee-brown/70">Password Security</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("password")}
                  className="text-olive-green font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <Lock className="h-3 w-3" />
                  <span>Change Password</span>
                </button>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-warm-ivory/40 border border-natural-beige/70">
                <span className="text-coffee-brown/70">Contact Details</span>
                <button
                  type="button"
                  onClick={() => onNavigateTab("contact")}
                  className="text-olive-green font-bold hover:underline cursor-pointer"
                >
                  Update Email/Phone
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
