import React from "react";
import HeroSection from "@/components/home/HeroSection";
import CategoryGrid from "@/components/home/CategoryGrid";
import DealsSection from "@/components/home/DealsSection";
import FeaturedProducts from "@/components/home/FeaturedProducts";
import BrandShowcase from "@/components/home/BrandShowcase";
import PromoBanner from "@/components/home/PromoBanner";
import NewArrivals from "@/components/home/NewArrivals";
import CustomerBenefits from "@/components/home/CustomerBenefits";
import CustomerReviews from "@/components/home/CustomerReviews";
import NewsletterSection from "@/components/home/NewsletterSection";
import ScrollToTop from "@/components/common/ScrollToTop";

export const metadata = {
  title: "ElectroMart – Smart Technology. Better Choices.",
  description:
    "Explore quality new and pre-owned electronics at ElectroMart. Flagship smartphones, laptops, audio gear, and accessories with verified 30-point inspection.",
};

export default function HomePage() {
  return (
    <div className="flex flex-col gap-4 sm:gap-6 pb-12 sm:pb-16 relative">
      {/* 1. Hero Section with Animated Mesh & Floating Product Widgets */}
      <HeroSection />

      {/* 2. Shop by Categories */}
      <CategoryGrid />

      {/* 3. Limited-Time Flash Deals & Live Countdown */}
      <DealsSection />

      {/* 4. Hand-Picked Featured Products (All, Brand New, Pre-Owned) */}
      <FeaturedProducts />

      {/* 5. Official Brands Marquee Showcase */}
      <BrandShowcase />

      {/* 6. Certified Pre-Owned Technical Diagnostics Spotlight */}
      <PromoBanner />

      {/* 7. Fresh Inventory New Arrivals */}
      <NewArrivals />

      {/* 8. Why Choose ElectroMart (Trust & Warranty Pillars) */}
      <CustomerBenefits />

      {/* 9. Verified Customer Testimonials Carousel */}
      <CustomerReviews />

      {/* 10. Insiders Club Newsletter Subscription */}
      <NewsletterSection />

      {/* 11. Interactive Scroll to Top Floating Button */}
      <ScrollToTop />
    </div>
  );
}
