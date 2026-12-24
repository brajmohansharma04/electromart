"use client";

import React, { useState } from "react";
import Image from "next/image";
import { 
  Menu, 
  Bell, 
  CheckCircle2, 
  Package, 
  AlertCircle,
  ExternalLink,
  LogOut
} from "lucide-react";
import Link from "next/link";

interface AdminHeaderProps {
  onOpenMobileMenu: () => void;
  title: string;
  subtitle?: string;
  onLogout?: () => void;
}

export default function AdminHeader({ onOpenMobileMenu, title, subtitle, onLogout }: AdminHeaderProps) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const notifications = [
    {
      id: 1,
      title: "New Order Received",
      desc: "EM-2026-9502 by Sneha Patil (₹23,999)",
      time: "10 mins ago",
      icon: Package,
      unread: true,
    },
    {
      id: 2,
      title: "Low Stock Alert",
      desc: "VoltMaster 100W GaN Charger has only 3 units left",
      time: "1 hour ago",
      icon: AlertCircle,
      unread: true,
    },
    {
      id: 3,
      title: "Delivery Completed",
      desc: "EM-2026-8092 delivered to Aarav Mehta in Bengaluru",
      time: "3 hours ago",
      icon: CheckCircle2,
      unread: false,
    },
  ];

  return (
    <header className="sticky top-0 z-20 h-20 bg-white border-b border-natural-beige px-4 sm:px-8 flex items-center justify-between shadow-2xs">
      {/* Left: Mobile trigger & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-natural-beige text-coffee-brown hover:bg-warm-ivory transition-colors cursor-pointer"
          aria-label="Open admin menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-coffee-brown tracking-tight">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden sm:block text-xs text-coffee-brown/60">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3 sm:gap-4">
        {/* Quick Store Link */}
        <Link
          href="/"
          target="_blank"
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-natural-beige bg-warm-ivory/50 text-xs font-semibold text-coffee-brown hover:bg-warm-ivory transition-colors"
        >
          <span>Live Store</span>
          <ExternalLink className="h-3.5 w-3.5 text-olive-green" />
        </Link>

        {/* Notification Bell */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2.5 rounded-xl border border-natural-beige text-coffee-brown hover:bg-warm-ivory transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-terracotta" />
          </button>

          {/* Notifications Dropdown */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-natural-beige shadow-xl p-4 z-50 animate-fadeIn">
              <div className="flex items-center justify-between pb-3 border-b border-natural-beige">
                <span className="font-bold text-xs uppercase tracking-wider text-coffee-brown">
                  Notifications (2 New)
                </span>
                <span className="text-[11px] font-semibold text-olive-green cursor-pointer hover:underline">
                  Mark all read
                </span>
              </div>

              <div className="divide-y divide-natural-beige/50 my-2 max-h-64 overflow-y-auto">
                {notifications.map((n) => {
                  const Icon = n.icon;
                  return (
                    <div key={n.id} className="py-2.5 flex items-start gap-3">
                      <div className={`p-2 rounded-xl mt-0.5 ${n.unread ? "bg-olive-green/10 text-olive-green" : "bg-warm-ivory text-coffee-brown/60"}`}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-coffee-brown truncate">
                            {n.title}
                          </p>
                          <span className="text-[10px] text-coffee-brown/50">
                            {n.time}
                          </span>
                        </div>
                        <p className="text-xs text-coffee-brown/70 mt-0.5">
                          {n.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-natural-beige text-center">
                <span className="text-[11px] font-bold text-coffee-brown/60">
                  Demo Simulated Alerts
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Admin Profile */}
        <div className="flex items-center gap-3 pl-2 sm:pl-3 border-l border-natural-beige">
          <div className="relative h-9 w-9 rounded-xl overflow-hidden bg-natural-beige border border-natural-beige">
            <Image
              src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80"
              alt="Admin Avatar"
              fill
              sizes="36px"
              className="object-cover"
            />
          </div>
          <div className="hidden sm:block text-left">
            <span className="text-xs font-bold text-coffee-brown block leading-tight">
              Aarav Admin
            </span>
            <span className="text-[10px] font-semibold text-olive-green uppercase tracking-wider block">
              Store Manager
            </span>
          </div>
        </div>

        {/* Logout Action */}
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign Out from Admin"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-natural-beige text-xs font-semibold text-terracotta hover:bg-terracotta/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        )}
      </div>
    </header>
  );
}
