import { useStore } from "@/providers/StoreProvider";

export function useWishlist() {
  const {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    moveToCart,
    totalWishlistItems,
    isHydrated,
  } = useStore();

  return {
    wishlist,
    addToWishlist,
    removeFromWishlist,
    toggleWishlist,
    isInWishlist,
    moveToCart,
    totalWishlistItems,
    isHydrated,
  };
}
