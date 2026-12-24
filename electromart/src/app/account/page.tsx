"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  LayoutDashboard,
  Loader2,
  Menu,
  X
} from "lucide-react";
import Container from "@/components/common/Container";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import AccountNav, { AccountTabKey } from "@/components/account/AccountNav";
import AccountOverview from "@/components/account/AccountOverview";
import PersonalInformationView from "@/components/account/PersonalInformationView";
import ChangePasswordView from "@/components/account/ChangePasswordView";
import ContactInformationView from "@/components/account/ContactInformationView";
import AddressesView from "@/components/account/AddressesView";
import PreferencesView from "@/components/account/PreferencesView";
import SecurityView from "@/components/account/SecurityView";
import DeleteAccountView from "@/components/account/DeleteAccountView";
import { getMyOrders } from "@/services/orderService";
import { Order } from "@/types/order.types";
import { useStore } from "@/providers/StoreProvider";
import { useAuth } from "@/providers/AuthProvider";
import { UserAddress } from "@/types/user.types";

function AccountContent() {
  const { user, isLoading: isAuthLoading, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Active Tab state
  const tabParam = searchParams.get("tab") as AccountTabKey | null;
  const [selectedTab, setSelectedTab] = useState<AccountTabKey>("overview");
  const activeTab = tabParam || selectedTab;
  const setActiveTab = (nextTab: AccountTabKey) => {
    setSelectedTab(nextTab);
    if (tabParam) {
      router.replace(`/account?tab=${encodeURIComponent(nextTab)}`);
    }
  };
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Orders State
  const [orders, setOrders] = useState<Order[]>([]);
  const { totalWishlistItems } = useStore();

  // Auth Guard
  useEffect(() => {
    if (!isAuthLoading && !user) {
      router.replace("/login?redirect=/account");
    }
  }, [user, isAuthLoading, router]);

  // Load orders
  useEffect(() => {
    if (!user) return;
    let isMounted = true;

    getMyOrders()
      .then((res) => {
        if (!isMounted) return;
        if (res.success && Array.isArray(res.orders)) {
          setOrders(res.orders);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleSelectTab = (tab: AccountTabKey) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    router.replace(`/account?tab=${tab}`, { scroll: false });
  };

  const handleAddressesUpdated = (addresses: UserAddress[]) => {
    refreshUser();
  };

  if (isAuthLoading || !user) {
    return (
      <div className="py-24 flex flex-col items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-olive-green mb-3" />
        <p className="text-xs font-semibold text-coffee-brown/70">
          Loading your account settings...
        </p>
      </div>
    );
  }

  return (
    <div className="py-6 sm:py-10">
      <Container>
        {/* Breadcrumbs */}
        <div className="mb-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "My Account", href: "/account" },
              ...(activeTab !== "overview"
                ? [{ label: activeTab.charAt(0).toUpperCase() + activeTab.slice(1) }]
                : []),
            ]}
          />
        </div>

        {/* Mobile Section Selector Button */}
        <div className="lg:hidden mb-4">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-white border border-natural-beige text-xs font-bold text-coffee-brown shadow-xs"
          >
            <div className="flex items-center gap-2">
              <span className="text-coffee-brown/60">Current Section:</span>
              <span className="text-olive-green capitalize font-extrabold">{activeTab}</span>
            </div>
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          {mobileMenuOpen && (
            <div className="mt-2 animate-fadeIn">
              <AccountNav activeTab={activeTab} onSelectTab={handleSelectTab} />
            </div>
          )}
        </div>

        {/* Dashboard Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Desktop Left Sidebar Navigation */}
          <div className="hidden lg:block lg:col-span-4 sticky top-24">
            <AccountNav activeTab={activeTab} onSelectTab={handleSelectTab} />
          </div>

          {/* Right Main Content Panel */}
          <div className="lg:col-span-8 min-h-[500px]">
            {activeTab === "overview" && (
              <AccountOverview
                user={user}
                orders={orders}
                wishlistCount={totalWishlistItems}
                onNavigateTab={handleSelectTab}
              />
            )}

            {activeTab === "personal" && (
              <PersonalInformationView user={user} />
            )}

            {activeTab === "password" && (
              <ChangePasswordView />
            )}

            {activeTab === "contact" && (
              <ContactInformationView
                user={user}
                onUserUpdated={() => refreshUser()}
              />
            )}

            {activeTab === "addresses" && (
              <AddressesView
                addresses={user.addresses || []}
                onAddressesUpdated={handleAddressesUpdated}
              />
            )}

            {activeTab === "preferences" && (
              <PreferencesView initialPreferences={user.preferences} />
            )}

            {activeTab === "security" && (
              <SecurityView onNavigateTab={handleSelectTab} />
            )}

            {activeTab === "delete" && (
              <DeleteAccountView />
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 flex flex-col items-center justify-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-olive-green mb-3" />
          <p className="text-xs font-semibold text-coffee-brown/70">
            Loading your account...
          </p>
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
