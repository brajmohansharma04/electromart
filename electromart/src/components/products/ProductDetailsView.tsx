"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  Star, 
  ShoppingBag, 
  Heart, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  BatteryCharging, 
  Plus, 
  Minus,
  Zap
} from "lucide-react";
import ProductGallery from "./ProductGallery";
import ProductCard from "@/components/common/ProductCard";
import ProductReviewsSection from "./ProductReviewsSection";
import Breadcrumbs from "@/components/common/Breadcrumbs";
import { formatCurrency } from "@/utils/formatCurrency";
import { useStore } from "@/providers/StoreProvider";
import { Product } from "@/types/product.types";
import { API_BASE_URL } from "@/config/api";

interface ProductDetailsViewProps {
  product: Product;
  relatedProducts: Product[];
}

export default function ProductDetailsView({
  product: initialProduct,
  relatedProducts,
}: ProductDetailsViewProps) {
  const [product, setProduct] = useState<Product>(initialProduct);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<"specs" | "description" | "inspection" | "reviews">("specs");
  const { addToCart, toggleWishlist, isInWishlist, isHydrated } = useStore();
  const router = useRouter();

  // Keep local state synchronized when server-provided product changes
  useEffect(() => {
    const timerId = setTimeout(() => {
      setProduct(initialProduct);
    }, 0);
    return () => clearTimeout(timerId);
  }, [initialProduct]);

  // Sync live product data from MongoDB Atlas API
  useEffect(() => {
    let isMounted = true;
    async function loadLiveDetails() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/products/${initialProduct.slug}`);
        if (res.ok) {
          const json = await res.json();
          if (isMounted && json.success && json.data) {
            setProduct(json.data);
          }
        }
      } catch {
        // Keep initial product if backend is offline
      }
    }
    loadLiveDetails();
    return () => {
      isMounted = false;
    };
  }, [initialProduct.slug]);

  const safeCategory = (product.category || "electronics").replace(/-/g, " ");
  const safeRating = typeof product.rating === "number" ? product.rating : 4.5;
  const safeReviewCount = typeof product.reviewCount === "number" ? product.reviewCount : 0;
  const safeOriginalPrice = product.originalPrice ?? product.price;

  const isWishlisted = isHydrated ? isInWishlist(product.id) : false;

  const discountPercent =
    safeOriginalPrice > product.price
      ? Math.round(((safeOriginalPrice - product.price) / safeOriginalPrice) * 100)
      : product.discount || 0;

  const handleQuantityChange = (delta: number) => {
    if (product.stock <= 0) return;
    setQuantity((prev) => Math.max(1, Math.min(product.stock, prev + delta)));
  };

  const handleAddToCart = () => {
    addToCart(product, quantity);
  };

  const handleBuyNow = () => {
    const success = addToCart(product, quantity);
    if (success) {
      router.push("/checkout");
    }
  };

  const handleToggleWishlist = () => {
    toggleWishlist(product);
  };

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* Breadcrumbs Navigation */}
      <Breadcrumbs
        items={[
          { label: "Products", href: "/products" },
          { label: safeCategory, href: `/products?category=${encodeURIComponent(product.category || "")}` },
          { label: product.name },
        ]}
      />

      {/* Main Top Section: Gallery + Product Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left Column: Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery product={product} />
        </div>

        {/* Right Column: Key Details & Purchasing Actions */}
        <div className="lg:col-span-6 flex flex-col gap-5">
          {/* Brand & Stock Pill */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-coffee-brown/60">
              {product.brand}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                product.stock > 0
                  ? "bg-olive-green/15 text-olive-green"
                  : "bg-terracotta/15 text-terracotta"
              }`}
            >
              {product.stock > 0 ? `In Stock (${product.stock} units)` : "Temporarily Sold Out"}
            </span>
          </div>

          {/* Product Title */}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-coffee-brown leading-snug">
            {product.name}
          </h1>

          {/* Ratings & Reviews */}
          <div className="flex items-center gap-3 text-xs text-coffee-brown/70 pb-3 border-b border-natural-beige">
            <div className="flex items-center text-terracotta">
              <Star className="h-4 w-4 fill-current" />
              <span className="ml-1 text-sm font-bold text-coffee-brown">
                {safeRating.toFixed(1)}
              </span>
            </div>
            <span>•</span>
            <span className="hover:underline cursor-pointer">{safeReviewCount} Verified Customer Reviews</span>
            <span>•</span>
            <span className="text-olive-green font-medium">100% Genuine Device</span>
          </div>

          {/* Pricing Row */}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-coffee-brown">
              {formatCurrency(product.price)}
            </span>
            {safeOriginalPrice > product.price && (
              <>
                <span className="text-base text-coffee-brown/50 line-through">
                  {formatCurrency(safeOriginalPrice)}
                </span>
                <span className="rounded-lg bg-terracotta/15 px-2 py-0.5 text-xs font-bold text-terracotta">
                  Save {discountPercent}% ({formatCurrency(safeOriginalPrice - product.price)})
                </span>
              </>
            )}
          </div>
          <p className="text-[11px] text-coffee-brown/60 -mt-2">
            Inclusive of all taxes. Free shipping on this item.
          </p>

          {/* Special Inspection Card for USED / PRE-OWNED Items */}
          {product.productType === "used" && (
            <div className="rounded-2xl bg-natural-beige/50 border border-natural-beige p-4 text-xs flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-2 border-b border-coffee-brown/10">
                <span className="font-bold text-coffee-brown flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-olive-green" />
                  <span>ElectroMart Certified Diagnostics Report</span>
                </span>
                <span className="rounded px-2 py-0.5 bg-olive-green text-pure-white text-[10px] font-bold">
                  {product.condition || "Like New"}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {product.batteryHealth && (
                  <div className="flex items-center gap-2">
                    <BatteryCharging className="h-4 w-4 text-olive-green" />
                    <div>
                      <span className="text-coffee-brown/60 block text-[10px]">Battery Health</span>
                      <span className="font-bold text-coffee-brown">{product.batteryHealth}% Peak Capacity</span>
                    </div>
                  </div>
                )}

                {product.purchaseYear && (
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-terracotta" />
                    <div>
                      <span className="text-coffee-brown/60 block text-[10px]">Original Release</span>
                      <span className="font-bold text-coffee-brown">{product.purchaseYear} Edition</span>
                    </div>
                  </div>
                )}
              </div>

              {product.physicalCondition && (
                <div className="text-[11px] text-coffee-brown/80 pt-1">
                  <strong>Cosmetics:</strong> {product.physicalCondition}
                </div>
              )}

              {product.accessories && product.accessories.length > 0 && (
                <div className="text-[11px] text-coffee-brown/80">
                  <strong>Box Includes:</strong> {product.accessories.join(", ")}
                </div>
              )}

              {product.knownDefects && (
                <div className="text-[11px] text-coffee-brown/70">
                  <strong>Defect Check:</strong> {product.knownDefects}
                </div>
              )}
            </div>
          )}

          {/* Quick Short Description */}
          <p className="text-xs sm:text-sm text-coffee-brown/80 leading-relaxed">
            {product.description}
          </p>

          {/* Quantity and Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-natural-beige">
            {/* Quantity Selector */}
            <div className="flex items-center justify-between border border-natural-beige rounded-xl bg-white p-1.5 h-12 w-full sm:w-36">
              <button
                type="button"
                onClick={() => handleQuantityChange(-1)}
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-natural-beige text-coffee-brown disabled:opacity-30 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-bold text-sm text-coffee-brown">{quantity}</span>
              <button
                type="button"
                onClick={() => handleQuantityChange(1)}
                disabled={quantity >= product.stock}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-natural-beige text-coffee-brown disabled:opacity-30 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {/* Add to Cart Button */}
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-olive-green hover:bg-olive-dark text-pure-white font-bold text-sm h-12 shadow-sm transition-all cursor-pointer active:scale-98"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Add to Cart</span>
            </button>

            {/* Wishlist Button */}
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
              className={`flex h-12 w-12 items-center justify-center rounded-xl border border-natural-beige transition-colors cursor-pointer shrink-0 ${
                isWishlisted
                  ? "bg-terracotta text-pure-white border-terracotta"
                  : "bg-white text-coffee-brown hover:bg-natural-beige"
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Buy Now Button */}
          <button
            type="button"
            onClick={handleBuyNow}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-terracotta hover:bg-terracotta-dark text-pure-white font-bold text-sm h-12 shadow-sm transition-all cursor-pointer active:scale-98"
          >
            <span>Instant Demo Buy Now</span>
          </button>

          {/* Trust Guarantees */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-natural-beige text-[11px] text-coffee-brown/75">
            <div className="flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-olive-green shrink-0" />
              <span>Fast 2-3 Day Delivery</span>
            </div>
            <div className="flex items-center gap-1.5">
              <RotateCcw className="h-4 w-4 text-terracotta shrink-0" />
              <span>7 Days Replacement</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-sage-green shrink-0" />
              <span>{product.warranty || "Warranty Covered"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Specifications, Description, Inspection, Reviews */}
      <div className="mt-8 rounded-3xl bg-white border border-natural-beige p-6 sm:p-8 shadow-xs">
        {/* Tab Headers */}
        <div className="flex flex-wrap items-center gap-2 border-b border-natural-beige pb-4 mb-6">
          {[
            { id: "specs", label: "Technical Specifications" },
            { id: "description", label: "Product Overview" },
            { id: "inspection", label: "Quality & Warranty" },
            { id: "reviews", label: `Reviews (${safeReviewCount})` },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? "bg-olive-green text-pure-white shadow-xs"
                    : "text-coffee-brown/70 hover:text-coffee-brown hover:bg-natural-beige/50"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div>
          {/* Tab 1: Specifications */}
          {activeTab === "specs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody>
                  {product.specifications && Object.keys(product.specifications).length > 0 ? (
                    Object.entries(product.specifications).map(([key, value], idx) => (
                      <tr
                        key={key}
                        className={idx % 2 === 0 ? "bg-warm-ivory/50" : "bg-white"}
                      >
                        <td className="py-3 px-4 font-bold text-coffee-brown w-1/3 border-b border-natural-beige/60">
                          {key}
                        </td>
                        <td className="py-3 px-4 text-coffee-brown/80 border-b border-natural-beige/60">
                          {value}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={2} className="py-4 text-center text-coffee-brown/60">
                        Specifications available upon request.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Tab 2: Description */}
          {activeTab === "description" && (
            <div className="flex flex-col gap-4 text-xs sm:text-sm text-coffee-brown/80 leading-relaxed max-w-3xl">
              <p>{product.description}</p>
              <h4 className="font-bold text-sm text-coffee-brown mt-2">Why Buy From ElectroMart:</h4>
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-coffee-brown/75">
                <li>100% genuine guaranteed authentic hardware.</li>
                <li>Carefully checked by certified technicians.</li>
                <li>Eco-friendly protective packing materials used.</li>
                <li>Dedicated support team available for configuration help.</li>
              </ul>
            </div>
          )}

          {/* Tab 3: Inspection & Warranty */}
          {activeTab === "inspection" && (
            <div className="flex flex-col gap-5 text-xs sm:text-sm">
              <div className="rounded-2xl bg-warm-ivory/60 p-5 border border-natural-beige">
                <h4 className="font-bold text-sm text-coffee-brown flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-olive-green" />
                  <span>The ElectroMart 30-Point Quality Inspection Standard</span>
                </h4>
                <p className="mt-2 text-xs text-coffee-brown/75 leading-relaxed">
                  Every product marked as verified pre-owned passes a multi-stage hardware evaluation including battery degradation testing, motherboard thermal analysis, screen digitizer precision check, microphone/speaker clarity, and water-seal integrity.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-natural-beige p-4">
                  <h5 className="font-bold text-xs text-coffee-brown mb-1">Warranty Coverage</h5>
                  <p className="text-xs text-coffee-brown/75">
                    {product.warranty || "Includes 6-month ElectroMart comprehensive store warranty."}
                  </p>
                </div>
                <div className="rounded-xl border border-natural-beige p-4">
                  <h5 className="font-bold text-xs text-coffee-brown mb-1">Return Window</h5>
                  <p className="text-xs text-coffee-brown/75">
                    Enjoy our 7-day hassle-free replacement period. If the product arrives different from description, exchange it instantly.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Reviews */}
          {activeTab === "reviews" && (
            <ProductReviewsSection
              productSlug={product.slug}
              productName={product.name}
            />
          )}
        </div>
      </div>

      {/* Related Products Grid */}
      {relatedProducts.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-coffee-brown">
                Related Products
              </h2>
              <p className="text-xs text-coffee-brown/70 mt-1">
                More great choices in {safeCategory}.
              </p>
            </div>
            <Link
              href={`/products?category=${product.category}`}
              className="text-xs font-semibold text-olive-green hover:underline"
            >
              See All
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {relatedProducts.slice(0, 4).map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
