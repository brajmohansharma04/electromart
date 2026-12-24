"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  User, 
  Package, 
  Heart, 
  MapPin, 
  Lock, 
  Bell, 
  ShieldCheck, 
  Smartphone, 
  Trash2, 
  LogOut,
  LayoutDashboard
} from "lucide-react";
import { useStore } from "@/providers/StoreProvider";
import { useToast } from "@/components/common/Toast";
import { useAuth } from "@/providers/AuthProvider";

export type AccountTabKey =
  | "overview"
  | "personal"
  | "password"
  | "contact"
  | "addresses"
  | "orders"
  | "wishlist"
  | "preferences"
  | "security"
  | "delete";

interface MenuItem {
  key: AccountTabKey;
  label: string;
  icon: React.ElementType;
  href: string;
  badge?: number;
  danger?: boolean;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

interface AccountNavProps {
  activeTab?: AccountTabKey;
  onSelectTab?: (tab: AccountTabKey) => void;
}

export default function AccountNav({ activeTab = "overview", onSelectTab }: AccountNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { totalCartItems, totalWishlistItems } = useStore();
  const { showToast } = useToast();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    showToast("Signed Out", "You have been logged out securely.", "info");
    router.push("/login");
  };

  const menuSections: MenuSection[] = [
    {
      title: "Core Account",
      items: [
        {
          key: "overview",
          label: "Dashboard Overview",
          icon: LayoutDashboard,
          href: "/account",
        },
        {
          key: "personal",
          label: "Personal Profile",
          icon: User,
          href: "/account?tab=personal",
        },
        {
          key: "password",
          label: "Change Password",
          icon: Lock,
          href: "/account?tab=password",
        },
        {
          key: "contact",
          label: "Email & Mobile",
          icon: Smartphone,
          href: "/account?tab=contact",
        },
      ],
    },
    {
      title: "Commerce & History",
      items: [
        {
          key: "orders",
          label: "My Orders",
          icon: Package,
          href: "/account/orders",
        },
        {
          key: "wishlist",
          label: "Saved Wishlist",
          icon: Heart,
          href: "/wishlist",
          badge: totalWishlistItems > 0 ? totalWishlistItems : undefined,
        },
        {
          key: "addresses",
          label: "Delivery Addresses",
          icon: MapPin,
          href: "/account?tab=addresses",
        },
      ],
    },
    {
      title: "Security & Control",
      items: [
        {
          key: "preferences",
          label: "Notifications & Consent",
          icon: Bell,
          href: "/account?tab=preferences",
        },
        {
          key: "security",
          label: "Account Security",
          icon: ShieldCheck,
          href: "/account?tab=security",
        },
        {
          key: "delete",
          label: "Deactivate Account",
          icon: Trash2,
          href: "/account?tab=delete",
          danger: true,
        },
      ],
    },
  ];

  const handleItemClick = (e: React.MouseEvent, item: { key: AccountTabKey; href: string }) => {
    // If on /account and onSelectTab is provided, switch tab without full page reload
    if (pathname === "/account" && onSelectTab) {
      if (item.key === "orders") {
        router.push("/account/orders");
      } else if (item.key === "wishlist") {
        router.push("/wishlist");
      } else {
        e.preventDefault();
        onSelectTab(item.key);
      }
    }
  };

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-white border border-natural-beige p-3 sm:p-4 shadow-xs">
      {menuSections.map((sec, idx) => (
        <div key={sec.title} className="space-y-1">
          {idx > 0 && <div className="my-2 border-t border-natural-beige/70" />}
          <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-coffee-brown/50">
            {sec.title}
          </div>

          {sec.items.map((item) => {
            const Icon = item.icon;
            const isTabActive = pathname === "/account" && activeTab === item.key;
            const isRouteActive = pathname === item.href;
            const isActive = isTabActive || isRouteActive;

            return (
              <Link
                key={item.key}
                href={item.href}
                onClick={(e) => handleItemClick(e, item)}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer ${
                  isActive
                    ? "bg-olive-green text-pure-white shadow-xs"
                    : item.danger
                    ? "text-terracotta hover:bg-terracotta/10"
                    : "text-coffee-brown/80 hover:bg-warm-ivory hover:text-coffee-brown"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 shrink-0 ${isActive ? "text-white" : item.danger ? "text-terracotta" : "text-olive-green"}`} />
                  <span className="line-clamp-1">{item.label}</span>
                </div>

                {item.badge !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive ? "bg-white text-olive-green" : "bg-terracotta text-pure-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}

      <div className="my-1 border-t border-natural-beige" />

      {/* Logout Action */}
      <button
        type="button"
        onClick={handleLogout}
        className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-terracotta hover:bg-terracotta/10 transition-colors text-left cursor-pointer active:scale-98"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        <span>Sign Out Securely</span>
      </button>
    </div>
  );
}
