import { useStore } from "@/providers/StoreProvider";

export function useCart() {
  const {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isInCart,
    cartSummary,
    totalCartItems,
    isHydrated,
  } = useStore();

  return {
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    isInCart,
    cartSummary,
    totalCartItems,
    isHydrated,
  };
}
