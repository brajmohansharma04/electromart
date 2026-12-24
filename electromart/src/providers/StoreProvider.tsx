"use client";

import React, { createContext, useContext, useSyncExternalStore, useCallback, useMemo, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Product } from "@/types/product.types";
import { CartItem, CartSummary } from "@/types/cart.types";
import { useToast } from "@/components/common/Toast";
import { useAuth } from "@/providers/AuthProvider";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";

interface StoreContextType {
  cart: CartItem[];
  wishlist: Product[];
  comparisonList: Product[];
  isHydrated: boolean;
  addToCart: (product: Product, quantity?: number) => boolean;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  isInCart: (productId: string) => boolean;
  addToWishlist: (product: Product) => void;
  removeFromWishlist: (productId: string) => void;
  toggleWishlist: (product: Product) => void;
  isInWishlist: (productId: string) => boolean;
  moveToCart: (product: Product) => void;
  addToCompare: (product: Product) => boolean;
  removeFromCompare: (productId: string) => void;
  toggleCompare: (product: Product) => void;
  clearCompare: () => void;
  isInCompare: (productId: string) => boolean;
  cartSummary: CartSummary;
  totalCartItems: number;
  totalWishlistItems: number;
  totalCompareItems: number;
}

const StoreContext = createContext<StoreContextType | null>(null);

const CART_STORAGE_KEY = "electromart_cart_v1";
const WISHLIST_STORAGE_KEY = "electromart_wishlist_v1";
const COMPARE_STORAGE_KEY = "electromart_compare_v1";
const STORAGE_EVENT = "electromart_store_update";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(STORAGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(STORAGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

let cachedCartRaw: string | null = null;
let cachedCartParsed: CartItem[] = [];

function getCartSnapshot(): CartItem[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(CART_STORAGE_KEY) || "[]";
  if (raw !== cachedCartRaw) {
    cachedCartRaw = raw;
    try {
      cachedCartParsed = JSON.parse(raw);
    } catch {
      cachedCartParsed = [];
    }
  }
  return cachedCartParsed;
}

const serverCartSnapshot: CartItem[] = [];
function getServerCartSnapshot(): CartItem[] {
  return serverCartSnapshot;
}

let cachedWishlistRaw: string | null = null;
let cachedWishlistParsed: Product[] = [];

function getWishlistSnapshot(): Product[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(WISHLIST_STORAGE_KEY) || "[]";
  if (raw !== cachedWishlistRaw) {
    cachedWishlistRaw = raw;
    try {
      cachedWishlistParsed = JSON.parse(raw);
    } catch {
      cachedWishlistParsed = [];
    }
  }
  return cachedWishlistParsed;
}

const serverWishlistSnapshot: Product[] = [];
function getServerWishlistSnapshot(): Product[] {
  return serverWishlistSnapshot;
}

let cachedCompareRaw: string | null = null;
let cachedCompareParsed: Product[] = [];

function getCompareSnapshot(): Product[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(COMPARE_STORAGE_KEY) || "[]";
  if (raw !== cachedCompareRaw) {
    cachedCompareRaw = raw;
    try {
      cachedCompareParsed = JSON.parse(raw);
    } catch {
      cachedCompareParsed = [];
    }
  }
  return cachedCompareParsed;
}

const serverCompareSnapshot: Product[] = [];
function getServerCompareSnapshot(): Product[] {
  return serverCompareSnapshot;
}

function notifyStoreUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(STORAGE_EVENT));
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const cart = useSyncExternalStore(subscribe, getCartSnapshot, getServerCartSnapshot);
  const wishlist = useSyncExternalStore(subscribe, getWishlistSnapshot, getServerWishlistSnapshot);
  const comparisonList = useSyncExternalStore(subscribe, getCompareSnapshot, getServerCompareSnapshot);
  const { showToast } = useToast();
  const { user } = useAuth();
  const router = useRouter();

  // Guest Add-to-Cart Modal State
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingModalProduct, setPendingModalProduct] = useState<Product | null>(null);
  const [pendingModalQuantity, setPendingModalQuantity] = useState(1);

  const isHydrated = typeof window !== "undefined";

  const handleCloseLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setPendingModalProduct(null);
  }, []);

  const handleConfirmLoginModal = useCallback(() => {
    if (typeof window !== "undefined" && pendingModalProduct) {
      const currentPath = window.location.pathname + window.location.search;
      const pendingAction = {
        product: pendingModalProduct,
        quantity: Math.max(1, pendingModalQuantity),
        returnUrl: currentPath || "/",
      };
      localStorage.setItem("electromart_pending_cart_action", JSON.stringify(pendingAction));
      setLoginModalOpen(false);
      router.push(`/login?redirect=${encodeURIComponent(currentPath || "/")}`);
    }
  }, [pendingModalProduct, pendingModalQuantity, router]);

  // --- Cart Actions ---
  const addToCart = useCallback(
    (product: Product, quantity = 1): boolean => {
      // Prompt professional Login Required modal for guest users
      if (!user || user.role !== "customer") {
        setPendingModalProduct(product);
        setPendingModalQuantity(Math.max(1, quantity));
        setLoginModalOpen(true);
        return false;
      }

      const current = getCartSnapshot();
      const existingIndex = current.findIndex((item) => item.product.id === product.id);
      let updated: CartItem[];

      if (existingIndex > -1) {
        updated = [...current];
        const newQty = Math.min(product.stock, updated[existingIndex].quantity + quantity);
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
        };
      } else {
        updated = [...current, { product, quantity: Math.min(product.stock, Math.max(1, quantity)) }];
      }

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();
      showToast("Added to Cart!", `${quantity}x ${product.name}`, "success");
      return true;
    },
    [user, router, showToast]
  );

  // PHASE 10.2: Automatically execute pending cart action upon successful customer login
  useEffect(() => {
    if (user && user.role === "customer") {
      const rawPending = localStorage.getItem("electromart_pending_cart_action");
      if (rawPending) {
        try {
          // Immediately remove the pending action to prevent duplicate execution
          localStorage.removeItem("electromart_pending_cart_action");
          const { product, quantity } = JSON.parse(rawPending);

          if (product && product.id) {
            const current = getCartSnapshot();
            const existingIndex = current.findIndex((item) => item.product.id === product.id);
            let updated: CartItem[];
            const qtyToAdd = Math.max(1, Number(quantity) || 1);

            if (existingIndex > -1) {
              updated = [...current];
              const newQty = Math.min(product.stock, updated[existingIndex].quantity + qtyToAdd);
              updated[existingIndex] = {
                ...updated[existingIndex],
                quantity: newQty,
              };
            } else {
              updated = [...current, { product, quantity: Math.min(product.stock, qtyToAdd) }];
            }

            localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updated));
            notifyStoreUpdate();
            showToast("Added to Cart!", `${qtyToAdd}x ${product.name}`, "success");
          }
        } catch {
          localStorage.removeItem("electromart_pending_cart_action");
        }
      }
    }
  }, [user, showToast]);

  const removeFromCart = useCallback(
    (productId: string) => {
      const current = getCartSnapshot();
      const item = current.find((i) => i.product.id === productId);
      const updated = current.filter((i) => i.product.id !== productId);

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();

      if (item) {
        showToast("Item Removed", `${item.product.name} removed from cart.`, "info");
      }
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        removeFromCart(productId);
        return;
      }

      const current = getCartSnapshot();
      const updated = current.map((item) => {
        if (item.product.id === productId) {
          const validQty = Math.min(item.product.stock, quantity);
          return { ...item, quantity: validQty };
        }
        return item;
      });

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([]));
    notifyStoreUpdate();
    showToast("Cart Cleared", "All items have been removed from your cart.", "info");
  }, [showToast]);

  const isInCart = useCallback(
    (productId: string) => {
      return cart.some((item) => item.product.id === productId);
    },
    [cart]
  );

  // --- Wishlist Actions ---
  const addToWishlist = useCallback(
    (product: Product) => {
      const current = getWishlistSnapshot();
      if (current.some((p) => p.id === product.id)) return;

      const updated = [...current, product];
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();
      showToast("Added to Wishlist", product.name, "success");
    },
    [showToast]
  );

  const removeFromWishlist = useCallback(
    (productId: string) => {
      const current = getWishlistSnapshot();
      const item = current.find((p) => p.id === productId);
      const updated = current.filter((p) => p.id !== productId);

      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();

      if (item) {
        showToast("Removed from Wishlist", item.name, "info");
      }
    },
    [showToast]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      const current = getWishlistSnapshot();
      const exists = current.some((p) => p.id === product.id);
      if (exists) {
        removeFromWishlist(product.id);
      } else {
        addToWishlist(product);
      }
    },
    [addToWishlist, removeFromWishlist]
  );

  const isInWishlist = useCallback(
    (productId: string) => {
      return wishlist.some((p) => p.id === productId);
    },
    [wishlist]
  );

  const moveToCart = useCallback(
    (product: Product) => {
      const added = addToCart(product, 1);
      if (added) {
        removeFromWishlist(product.id);
      }
    },
    [addToCart, removeFromWishlist]
  );

  // --- Comparison Actions (Phase 1) ---
  const addToCompare = useCallback(
    (product: Product): boolean => {
      const current = getCompareSnapshot();
      if (current.some((p) => p.id === product.id)) {
        showToast("Already in Comparison", `${product.name} is already in your comparison list.`, "info");
        return true;
      }
      if (current.length >= 4) {
        showToast("Comparison Limit Reached", "You can compare up to 4 products at a time.", "warning");
        return false;
      }
      const updated = [...current, product];
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();
      showToast("Added to Compare", `${product.name} (${updated.length}/4 selected)`, "success");
      return true;
    },
    [showToast]
  );

  const removeFromCompare = useCallback(
    (productId: string) => {
      const current = getCompareSnapshot();
      const updated = current.filter((p) => p.id !== productId);
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(updated));
      notifyStoreUpdate();
      showToast("Removed from Compare", "Product removed from comparison list.", "info");
    },
    [showToast]
  );

  const toggleCompare = useCallback(
    (product: Product) => {
      const current = getCompareSnapshot();
      if (current.some((p) => p.id === product.id)) {
        removeFromCompare(product.id);
      } else {
        addToCompare(product);
      }
    },
    [addToCompare, removeFromCompare]
  );

  const clearCompare = useCallback(() => {
    localStorage.removeItem(COMPARE_STORAGE_KEY);
    notifyStoreUpdate();
    showToast("Comparison Cleared", "All products cleared from comparison.", "info");
  }, [showToast]);

  const isInCompare = useCallback(
    (productId: string) => {
      return comparisonList.some((p) => p.id === productId);
    },
    [comparisonList]
  );

  // --- Calculations ---
  const cartSummary = useMemo<CartSummary>(() => {
    const subtotal = cart.reduce((acc, item) => acc + item.product.price * item.quantity, 0);
    const originalSubtotal = cart.reduce(
      (acc, item) => acc + (item.product.originalPrice || item.product.price) * item.quantity,
      0
    );
    const discount = originalSubtotal > subtotal ? originalSubtotal - subtotal : 0;
    const shipping = subtotal > 999 || subtotal === 0 ? 0 : 99;
    const total = subtotal + shipping;
    const itemCount = cart.reduce((acc, item) => acc + item.quantity, 0);

    return {
      subtotal,
      discount,
      shipping,
      total,
      itemCount,
    };
  }, [cart]);

  const totalCartItems = cartSummary.itemCount;
  const totalWishlistItems = wishlist.length;
  const totalCompareItems = comparisonList.length;

  const value = useMemo<StoreContextType>(
    () => ({
      cart,
      wishlist,
      comparisonList,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isInCart,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      moveToCart,
      addToCompare,
      removeFromCompare,
      toggleCompare,
      clearCompare,
      isInCompare,
      cartSummary,
      totalCartItems,
      totalWishlistItems,
      totalCompareItems,
    }),
    [
      cart,
      wishlist,
      comparisonList,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      isInCart,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      moveToCart,
      addToCompare,
      removeFromCompare,
      toggleCompare,
      clearCompare,
      isInCompare,
      cartSummary,
      totalCartItems,
      totalWishlistItems,
      totalCompareItems,
    ]
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <LoginRequiredModal
        isOpen={loginModalOpen}
        onClose={handleCloseLoginModal}
        onConfirmLogin={handleConfirmLoginModal}
        product={pendingModalProduct}
        quantity={pendingModalQuantity}
      />
    </StoreContext.Provider>
  );
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within a StoreProvider");
  }
  return context;
}
