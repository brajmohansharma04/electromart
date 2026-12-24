"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  Zap, 
  Search, 
  Heart, 
  ShoppingBag, 
  User, 
  Menu, 
  X,
  ShieldCheck,
  ChevronDown,
  Package,
  LayoutDashboard,
  LogOut,
  LogIn,
  UserPlus,
  Truck,
  RotateCcw,
  Headphones,
  Sparkles,
  KeyRound,
  MapPin,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  Phone
} from "lucide-react";
import { useStore } from "@/providers/StoreProvider";
import { useAuth } from "@/providers/AuthProvider";
import ToggleTheme from "@/components/common/ToggleTheme";
import ChangePasswordModal from "@/components/account/ChangePasswordModal";

interface NavLink {
  label: string;
  href: string;
  badge?: string;
  badgeVariant?: "new" | "used" | "deal";
}

const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/products" },
  { label: "Categories", href: "/categories" },
  { label: "Deals", href: "/products?deals=true", badge: "HOT", badgeVariant: "deal" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const pathname = usePathname();
  const router = useRouter();
  const { totalCartItems, totalWishlistItems, isHydrated } = useStore();
  const { user, isLoading, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileMenuOpen(false);
    }
  };

  // Close user dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close dropdowns on route changes
  useEffect(() => {
    const timerId = setTimeout(() => {
      setUserDropdownOpen(false);
      setMobileMenuOpen(false);
    }, 0);
    return () => clearTimeout(timerId);
  }, [pathname]);

  const handleLogout = async () => {
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    await logout();
    router.push("/login");
  };

  const displayName = (() => {
    if (!user || !user.name) return "User";
    const trimmed = user.name.trim();
    if (trimmed.toLowerCase().startsWith("electromart")) {
      return user.role === "admin" ? "Admin" : trimmed.replace(/electromart\s*/i, "").trim() || "User";
    }
    return trimmed.split(" ")[0];
  })();

  // Hide customer storefront navbar completely inside the admin portal
  if (pathname?.startsWith("/admin")) return null;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-800 bg-[#0c0e12] text-white shadow-lg">
      {/* 1. Top Utility Bar: Shipping, Returns, Certified Electronics & 24/7 Helpline */}
      <div className="w-full bg-[#07080a] border-b border-zinc-800/80 text-[11px] text-zinc-400 py-1.5 hidden md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5 text-zinc-300">
              <Truck className="h-3.5 w-3.5 text-sky-400" />
              <span>Free Express Delivery on orders over ₹999</span>
            </span>
            <span className="flex items-center gap-1.5">
              <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
              <span>30-Day Hassle-Free Returns</span>
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>100% Certified Electronics</span>
            </span>
          </div>

          <div className="flex items-center gap-5">
            <Link href="/track-order" className="hover:text-sky-400 transition-colors flex items-center gap-1">
              <Package className="h-3.5 w-3.5 text-sky-400" />
              <span>Track Order</span>
            </Link>
            <span className="text-zinc-600">•</span>
            <span className="flex items-center gap-1 text-zinc-300">
              <Headphones className="h-3.5 w-3.5 text-amber-400" />
              <span>24/7 Priority Support: <strong className="text-white">+91 1800-258-3600</strong></span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. Main Luxury Navbar */}
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand Logo with Electric Blue Glow */}
        <Link 
          href="/" 
          className="group flex items-center gap-3 transition-opacity hover:opacity-95"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-md shadow-sky-500/25 transition-transform group-hover:scale-105">
            <Zap className="h-6 w-6 fill-current text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-xl font-extrabold tracking-tight text-white">
              Electro<span className="text-sky-400">Mart</span>
            </span>
            <span className="text-[10px] tracking-widest text-zinc-400 uppercase font-semibold">
              Luxury Electronics
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links with Electric Blue Active Indicator */}
        <nav className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            const isActive = pathname === link.href || (link.href === "/products" && pathname.startsWith("/products"));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-3.5 py-2 text-sm font-medium transition-all rounded-lg ${
                  isActive
                    ? "text-sky-400 bg-sky-500/10 font-bold border-b-2 border-sky-400 shadow-xs"
                    : "text-zinc-300 hover:text-white hover:bg-zinc-800/60"
                }`}
              >
                <span>{link.label}</span>
                {link.badge && (
                  <span
                    className={`ml-1.5 rounded px-1.5 py-0.2 text-[9px] font-extrabold tracking-wide uppercase ${
                      link.badgeVariant === "deal"
                        ? "bg-amber-400 text-stone-950 animate-pulse"
                        : link.badgeVariant === "new"
                        ? "bg-sky-500 text-white"
                        : "bg-emerald-500 text-white"
                    }`}
                  >
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Search Bar & Action Icons */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Functional Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative w-48 lg:w-64">
            <input
              type="text"
              placeholder="Search smartphones, laptops..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-800/80 hover:bg-slate-800 focus:bg-slate-900 border border-slate-700/80 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all"
            />
            <Search className="h-4 w-4 text-slate-400 absolute left-3 pointer-events-none" />
          </form>

          {/* Search Button for Mobile */}
          <Link
            href="/search"
            aria-label="Search products"
            className="md:hidden flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-800 hover:text-sky-400 transition-colors"
          >
            <Search className="h-5 w-5" />
          </Link>

          {/* Wishlist Link */}
          <Link
            href="/wishlist"
            aria-label="Wishlist"
            className="relative flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-800 hover:text-rose-400 transition-colors"
          >
            <Heart className="h-5 w-5" />
            {isHydrated && totalWishlistItems > 0 && (
              <span className="absolute top-1 right-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
                {totalWishlistItems}
              </span>
            )}
          </Link>

          {/* Cart Link with Premium Blue Primary Theme */}
          <Link
            href="/cart"
            aria-label="Shopping Cart"
            className="relative flex h-10 px-3.5 items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all shadow-md shadow-blue-600/30 active:scale-95 cursor-pointer"
          >
            <ShoppingBag className="h-4.5 w-4.5 stroke-[2.2]" />
            <span className="text-xs font-bold hidden sm:inline">Cart</span>
            {isHydrated && totalCartItems > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white text-blue-700 px-1.5 text-[10px] font-black shadow-xs">
                {totalCartItems}
              </span>
            )}
          </Link>

          {/* Theme Toggle Button (Animated Dark/Light with circle-spread) */}
          <ToggleTheme animationVariant="circle-spread" />

          {/* Desktop Authentication State Controls */}
          {isLoading ? (
            <div className="hidden sm:flex h-9 w-24 items-center justify-center rounded-xl bg-zinc-800 animate-pulse" />
          ) : user ? (
            /* Logged-in State: User icon + First Name with Dropdown Menu */
            <div className="relative hidden sm:block" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                className="flex items-center gap-2 h-10 px-3 rounded-xl bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 hover:text-white transition-all cursor-pointer border border-zinc-700/80 shadow-xs active:scale-95"
                aria-expanded={userDropdownOpen}
                aria-haspopup="true"
                aria-label="My Account"
              >
                <div className="relative flex items-center justify-center">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-6 w-6 rounded-full object-cover ring-1 ring-olive-green"
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-olive-green text-pure-white text-[11px] font-bold">
                      {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                    </div>
                  )}
                  <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-[#0c0e12]" />
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-[10px] text-zinc-400 leading-tight">My Account</span>
                  <span className="text-xs font-bold truncate max-w-[95px] text-white leading-tight">
                    {displayName}
                  </span>
                </div>
                <ChevronDown className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${userDropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Account Dropdown Menu / Profile Popup */}
              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-[#14171d] border border-zinc-800 p-3 text-zinc-200 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
                  {/* Profile Header Details Card */}
                  <div className="p-3 rounded-xl bg-zinc-900/90 border border-zinc-800/80 mb-2">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        {user.avatarUrl ? (
                          <img
                            src={user.avatarUrl}
                            alt={user.name}
                            className="h-11 w-11 rounded-xl object-cover ring-2 ring-olive-green"
                          />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-olive-green text-pure-white text-base font-bold shadow-xs">
                            {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                          </div>
                        )}
                        <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-[#14171d]" title="Active Account">
                          <span className="h-1.5 w-1.5 rounded-full bg-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-xs font-bold text-white truncate">{user.name}</p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[9px] font-bold text-emerald-400 border border-emerald-500/30">
                            Active
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 truncate flex items-center gap-1 mt-0.5">
                          <Mail className="h-3 w-3 shrink-0 text-zinc-500" />
                          <span className="truncate">{user.email}</span>
                        </p>
                        <p className="text-[10px] text-zinc-500 flex items-center gap-1 mt-0.5">
                          <span>ID: #{user._id ? user._id.slice(-6).toUpperCase() : "CUST"}</span>
                          <span>•</span>
                          <span className="flex items-center gap-0.5 text-emerald-400 font-medium">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            Verified
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Secondary Account Info */}
                    <div className="mt-2.5 pt-2 border-t border-zinc-800 flex items-center justify-between text-[10px] text-zinc-400">
                      <div className="flex items-center gap-1">
                        <Phone className="h-2.5 w-2.5 text-zinc-500" />
                        <span>{user.phone || "No phone linked"}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="h-2.5 w-2.5 text-zinc-500" />
                        <span>
                          Since {user.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "2026"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Menu Links */}
                  <div className="space-y-0.5 py-1 text-xs">
                    <Link
                      href="/account"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <User className="h-4 w-4 text-sky-400" />
                        <span>My Profile</span>
                      </div>
                      <span className="text-[10px] text-zinc-500">View & Edit</span>
                    </Link>

                    <Link
                      href="/account/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Package className="h-4 w-4 text-sky-400" />
                        <span>My Orders</span>
                      </div>
                      <span className="text-[10px] text-zinc-500">History</span>
                    </Link>

                    <Link
                      href="/wishlist"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <Heart className="h-4 w-4 text-rose-400" />
                        <span>My Wishlist</span>
                      </div>
                      {totalWishlistItems > 0 && (
                        <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-400">
                          {totalWishlistItems}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/account?tab=addresses"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-2 font-medium text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                    >
                      <div className="flex items-center gap-2.5">
                        <MapPin className="h-4 w-4 text-emerald-400" />
                        <span>My Addresses</span>
                      </div>
                      <span className="text-[10px] text-zinc-500">Manage</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setIsChangePasswordOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-amber-300 hover:bg-amber-500/10 transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <KeyRound className="h-4 w-4 text-amber-400" />
                        <span>Change Password</span>
                      </div>
                      <span className="text-[10px] text-amber-400/80 font-semibold">Security</span>
                    </button>

                    {user.role === "admin" && (
                      <Link
                        href="/admin/dashboard"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center justify-between rounded-xl px-3 py-2 font-bold text-amber-400 bg-amber-400/10 hover:bg-amber-400/20 transition-colors"
                      >
                        <div className="flex items-center gap-2.5">
                          <LayoutDashboard className="h-4 w-4" />
                          <span>Admin Dashboard</span>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider rounded bg-amber-400/30 px-1.5 py-0.5">Admin</span>
                      </Link>
                    )}
                  </div>

                  {/* Logout Action */}
                  <div className="border-t border-zinc-800 pt-1.5 mt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors text-left cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out from ElectroMart</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Logged-out State: Sign In and Login buttons */
            <div className="hidden sm:flex items-center gap-2">
              <Link
                href="/register"
                className="px-3.5 py-1.5 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/login"
                className="px-4 py-1.5 rounded-xl bg-amber-400 text-xs font-extrabold text-stone-950 hover:bg-amber-300 transition-colors shadow-sm shadow-amber-400/20 active:scale-95"
              >
                Login
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle mobile menu"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-800 hover:text-white lg:hidden transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="border-t border-zinc-800 bg-[#0d0f13] px-4 py-6 lg:hidden animate-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col gap-1.5">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href === "/products" && pathname.startsWith("/products"));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium transition-colors ${
                    isActive
                      ? "bg-sky-500/10 text-sky-400 font-bold border-l-4 border-sky-400"
                      : "text-zinc-300 hover:bg-zinc-800/60 hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                        link.badgeVariant === "deal"
                          ? "bg-amber-400 text-stone-950"
                          : link.badgeVariant === "new"
                          ? "bg-sky-500 text-white"
                          : "bg-emerald-500 text-white"
                      }`}
                    >
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            <div className="my-2 border-t border-zinc-800" />

            {/* Quick Mobile Links */}
            <Link
              href="/cart"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-850 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-4 w-4 text-amber-400" />
                <span>Shopping Cart</span>
              </div>
              {isHydrated && totalCartItems > 0 && (
                <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs font-extrabold text-stone-950">
                  {totalCartItems}
                </span>
              )}
            </Link>

            <Link
              href="/wishlist"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-850 hover:text-white transition-colors"
            >
              <div className="flex items-center gap-3">
                <Heart className="h-4 w-4 text-rose-500" />
                <span>Saved Wishlist</span>
              </div>
              {isHydrated && totalWishlistItems > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">
                  {totalWishlistItems}
                </span>
              )}
            </Link>

            <Link
              href="/used-products"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-850 hover:text-white transition-colors"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Used Electronics Inspection Guide</span>
            </Link>

            {/* Mobile Theme Switcher */}
            <div className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-zinc-300 bg-zinc-800/40 border border-zinc-800">
              <span className="font-medium">Theme Mode</span>
              <ToggleTheme animationVariant="circle-spread" size="sm" showLabel={true} />
            </div>

            <div className="my-2 border-t border-zinc-800" />

            {/* Mobile Auth Section */}
            {isLoading ? (
              <div className="h-12 rounded-xl bg-zinc-800/40 animate-pulse my-2" />
            ) : user ? (
              /* Mobile Logged-in Menu */
              <div className="space-y-1">
                <div className="px-4 py-2 bg-zinc-800/60 border border-zinc-700/60 rounded-xl mb-2">
                  <p className="text-xs font-bold text-white flex items-center gap-2">
                    <User className="h-4 w-4 text-sky-400" />
                    <span>{user.name}</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{user.email}</p>
                </div>

                <Link
                  href="/account"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <User className="h-4 w-4 text-sky-400" />
                  <span>My Account / Profile</span>
                </Link>

                <Link
                  href="/account/orders"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <Package className="h-4 w-4 text-sky-400" />
                  <span>My Orders</span>
                </Link>

                <Link
                  href="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Heart className="h-4 w-4 text-rose-400" />
                    <span>My Wishlist</span>
                  </div>
                  {totalWishlistItems > 0 && (
                    <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-400">
                      {totalWishlistItems}
                    </span>
                  )}
                </Link>

                <Link
                  href="/account?tab=addresses"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <MapPin className="h-4 w-4 text-emerald-400" />
                  <span>My Addresses</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setIsChangePasswordOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-amber-300 hover:bg-amber-500/10 transition-colors text-left cursor-pointer"
                >
                  <KeyRound className="h-4 w-4 text-amber-400" />
                  <span>Change Password</span>
                </button>

                {user.role === "admin" && (
                  <Link
                    href="/admin/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm text-amber-400 bg-amber-400/10 hover:bg-zinc-800 transition-colors"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-rose-400 hover:bg-rose-500/10 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              /* Mobile Logged-out Menu: Sign In & Login */
              <div className="flex flex-col gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-3 text-sm font-extrabold text-stone-950 hover:bg-amber-300 transition-colors shadow-sm shadow-amber-400/20 active:scale-95"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-3 text-sm font-bold text-zinc-200 hover:bg-zinc-800 hover:text-white transition-colors"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Sign In</span>
                </Link>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Change Password Modal */}
      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
      />
    </header>
  );
}
