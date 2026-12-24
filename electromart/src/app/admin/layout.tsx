"use client";

import React, { useState, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogIn, Store, Loader2 } from "lucide-react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import { useAuth } from "@/providers/AuthProvider";
import { API_BASE_URL, getApiConfigError, parseApiJson } from "@/config/api";

const AUTH_KEY = "electromart_admin_auth";
const AUTH_EVENT = "electromart_admin_auth_change";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [accessDeniedReason, setAccessDeniedReason] = useState<string | null>(null);

  // If visiting /admin/login, bypass the admin shell entirely
  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (isLoginPage) {
      return;
    }

    let isMounted = true;

    async function verifyAdminSession() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include", // Validate HTTP-only token on server
        });

        if (!isMounted) return;

        if (res.ok) {
          const data = await parseApiJson<{
            success?: boolean;
            user?: { role?: string };
          }>(res);
          if (data.success && data.user) {
            // Verify strict admin role on backend response
            if (data.user.role === "admin") {
              setIsAdminVerified(true);
              setAccessDeniedReason(null);
              if (typeof window !== "undefined") {
                localStorage.setItem(AUTH_KEY, "true");
                window.dispatchEvent(new Event(AUTH_EVENT));
              }
            } else {
              // User is logged in as a normal customer attempting to access /admin
              setIsAdminVerified(false);
              setAccessDeniedReason("Access Denied: Customer accounts are strictly prohibited from accessing the Administrator Portal.");
              if (typeof window !== "undefined") {
                localStorage.removeItem(AUTH_KEY);
                window.dispatchEvent(new Event(AUTH_EVENT));
              }
            }
          } else {
            // Unauthenticated
            setIsAdminVerified(false);
            if (typeof window !== "undefined") {
              localStorage.removeItem(AUTH_KEY);
              window.dispatchEvent(new Event(AUTH_EVENT));
            }
            router.replace("/admin/login");
          }
        } else {
          // 401 or other error -> Redirect to admin login
          setIsAdminVerified(false);
          if (typeof window !== "undefined") {
            localStorage.removeItem(AUTH_KEY);
            window.dispatchEvent(new Event(AUTH_EVENT));
          }
          router.replace("/admin/login");
        }
      } catch (err: unknown) {
        if (isMounted) {
          setIsAdminVerified(false);
          const configError = getApiConfigError();
          if (configError) {
            setAccessDeniedReason(configError);
          } else {
            console.error("Admin session verification error:", err);
            router.replace("/admin/login");
          }
        }
      } finally {
        if (isMounted) {
          setIsCheckingAuth(false);
        }
      }
    }

    verifyAdminSession();

    return () => {
      isMounted = false;
    };
  }, [pathname, isLoginPage, router]);

  // Handle Admin Logout
  const handleAdminLogout = async () => {
    setIsAdminVerified(false);
    setAccessDeniedReason(null);
    setIsCheckingAuth(true);
    await logout();
    if (typeof window !== "undefined") {
      localStorage.removeItem(AUTH_KEY);
      window.dispatchEvent(new Event(AUTH_EVENT));
    }
    router.push("/admin/login");
  };

  // 1. If currently on /admin/login, render the login page directly
  if (isLoginPage) {
    return <>{children}</>;
  }

  // 2. Loading State: Checking authorization
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-warm-ivory flex items-center justify-center p-4">
        <div className="text-center p-8 space-y-3 rounded-3xl bg-white border border-natural-beige shadow-sm max-w-sm w-full">
          <Loader2 className="h-8 w-8 text-olive-green animate-spin mx-auto" />
          <h2 className="text-sm font-bold text-coffee-brown">
            Verifying Admin Authorization
          </h2>
          <p className="text-xs text-coffee-brown/60">
            Validating security session with ElectroMart operations...
          </p>
        </div>
      </div>
    );
  }

  // 3. Customer Access Denied View (Scenario 5 & 6)
  if (accessDeniedReason) {
    return (
      <div className="min-h-screen bg-warm-ivory flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl bg-white border border-natural-beige p-7 sm:p-9 shadow-lg text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-terracotta/15 text-terracotta mb-4">
            <ShieldAlert className="h-9 w-9 stroke-[1.75]" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-coffee-brown tracking-tight">
            Access Restricted (403)
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-coffee-brown/80 leading-relaxed">
            {accessDeniedReason}
          </p>
          <div className="mt-4 p-3 rounded-2xl bg-warm-ivory border border-natural-beige text-[11px] text-coffee-brown/70 text-left">
            Administrator dashboard APIs independently verify your role from the server. Modifying local storage or browser state does not grant administrative privileges.
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/admin/login"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-olive-green hover:bg-olive-dark text-pure-white py-3 text-xs font-bold shadow-xs transition-colors"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In with Administrator Account</span>
            </Link>

            <Link
              href="/account"
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-natural-beige bg-warm-ivory/40 hover:bg-natural-beige text-coffee-brown py-3 text-xs font-bold transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Return to Customer Account</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-coffee-brown/60 hover:text-coffee-brown mt-2"
            >
              <Store className="h-3.5 w-3.5 text-olive-green" />
              <span>Back to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 4. If not verified (e.g. redirecting to /admin/login)
  if (!isAdminVerified) {
    return null;
  }

  // 5. Authorized Administrator View
  return (
    <div className="min-h-screen bg-warm-ivory flex">
      {/* Sidebar */}
      <AdminSidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader
          onOpenMobileMenu={() => setMobileOpen(true)}
          title="ElectroMart Operations Portal"
          subtitle="Real-time simulated store performance, orders, customers & inventory"
          onLogout={handleAdminLogout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
