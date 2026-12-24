"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingBag, 
  Users, 
  Store, 
  X,
  Zap,
  ShieldCheck,
  Mail,
  Percent,
  Star,
  ShieldAlert
} from "lucide-react";

interface AdminSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function AdminSidebar({ mobileOpen, onCloseMobile }: AdminSidebarProps) {
  const pathname = usePathname();

  const links = [
    {
      label: "Dashboard",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    {
      label: "Products",
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "Orders",
      href: "/admin/orders",
      icon: ShoppingBag,
    },
    {
      label: "Customers",
      href: "/admin/customers",
      icon: Users,
    },
    {
      label: "Newsletter & Campaigns",
      href: "/admin/newsletter",
      icon: Mail,
    },
    {
      label: "Coupons & Discounts",
      href: "/admin/coupons",
      icon: Percent,
    },
    {
      label: "Product Reviews",
      href: "/admin/reviews",
      icon: Star,
    },
    {
      label: "Fraud Detection",
      href: "/admin/fraud",
      icon: ShieldAlert,
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-coffee-brown text-warm-ivory border-r border-coffee-light">
      {/* Brand Header */}
      <div className="h-20 flex items-center justify-between px-6 border-b border-coffee-light">
        <Link 
          href="/admin/dashboard" 
          className="flex items-center gap-3"
          onClick={onCloseMobile}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-olive-green text-pure-white font-bold">
            <Zap className="h-5 w-5 fill-current" />
          </div>
          <div>
            <span className="text-base font-bold text-warm-ivory tracking-tight block">
              Electro<span className="text-sage-green">Admin</span>
            </span>
            <span className="text-[10px] tracking-widest text-warm-ivory/60 uppercase">
              Management Portal
            </span>
          </div>
        </Link>

        {/* Mobile close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-2 rounded-xl text-warm-ivory/70 hover:text-warm-ivory hover:bg-coffee-light transition-colors"
          aria-label="Close admin menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-warm-ivory/50">
          Core Management
        </div>

        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);

          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onCloseMobile}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all ${
                isActive
                  ? "bg-olive-green text-pure-white shadow-sm font-bold"
                  : "text-warm-ivory/80 hover:bg-coffee-light hover:text-warm-ivory"
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? "text-pure-white" : "text-sage-green"}`} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Bottom Switcher: Back to Customer Store */}
      <div className="p-4 border-t border-coffee-light bg-coffee-dark/60 space-y-3">
        <div className="flex items-center gap-2 px-2 text-[11px] text-warm-ivory/70">
          <ShieldCheck className="h-3.5 w-3.5 text-sage-green" />
          <span>Demo Admin Role Active</span>
        </div>

        <Link
          href="/"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border border-coffee-light bg-coffee-light/50 hover:bg-coffee-light text-xs font-bold text-warm-ivory transition-colors"
        >
          <Store className="h-4 w-4 text-sage-green" />
          <span>Return to Storefront</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-coffee-brown/70 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl z-50">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
