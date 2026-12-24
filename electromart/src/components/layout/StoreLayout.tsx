"use client";

import React from "react";
import { usePathname } from "next/navigation";
import AnnouncementBar from "./AnnouncementBar";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ComparisonFloatingBar from "@/components/common/ComparisonFloatingBar";
import AiShoppingAssistant from "@/components/ai/AiShoppingAssistant";
import WhatsAppSupport from "@/components/common/WhatsAppSupport";

interface StoreLayoutProps {
  children: React.ReactNode;
}

export default function StoreLayout({ children }: StoreLayoutProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <main className="flex-1 w-full min-h-screen">
        {children}
      </main>
    );
  }

  return (
    <>
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        {children}
      </main>
      <ComparisonFloatingBar />
      <AiShoppingAssistant />
      <WhatsAppSupport />
      <Footer />
    </>
  );
}
