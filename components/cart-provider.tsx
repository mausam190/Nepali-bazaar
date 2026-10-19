"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CART_STORAGE_KEY, MAX_CART_ITEMS, MAX_QUANTITY, readStoredCart, type CartItem } from "@/lib/cart";

type CartContextValue = {
  items: CartItem[]; ready: boolean; storageUnavailable: boolean;
  add: (productId: string, stock: number) => void;
  remove: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};
const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  useEffect(() => {
    try { setItems(readStoredCart(localStorage.getItem(CART_STORAGE_KEY))); }
    catch { setStorageUnavailable(true); }
    setReady(true);
    function sync(event: StorageEvent) {
      if (event.key === CART_STORAGE_KEY || event.key === null) setItems(readStoredCart(event.newValue));
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ version: 1, items })); }
    catch { setStorageUnavailable(true); }
  }, [items, ready]);
  const add = useCallback((productId: string, stock: number) => {
    setItems((current) => {
      if (stock < 1) return current;
      const existing = current.find((item) => item.productId === productId);
      if (existing) return current.map((item) => item.productId === productId ? { ...item, quantity: Math.min(item.quantity + 1, stock, MAX_QUANTITY) } : item);
      return current.length >= MAX_CART_ITEMS ? current : [...current, { productId, quantity: 1 }];
    });
  }, []);
  const remove = useCallback((productId: string) => setItems((current) => current.filter((item) => item.productId !== productId)), []);
  const setQuantity = useCallback((productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return;
    setItems((current) => current.map((item) => item.productId === productId ? { ...item, quantity } : item));
  }, []);
  const clear = useCallback(() => {
    setItems([]);
    // Persist immediately, so a navigation after checkout cannot restore old items.
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ version: 1, items: [] })); }
    catch { setStorageUnavailable(true); }
  }, []);
  const value = useMemo(() => ({ items, ready, storageUnavailable, add, remove, setQuantity, clear }), [items, ready, storageUnavailable, add, remove, setQuantity, clear]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) throw new Error("CartProvider is required.");
  return cart;
}
