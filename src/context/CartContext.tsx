"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";

export interface CartItem {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_price?: number | null;
  image_url: string;
  quantity: number;
  stock: number;
  sku?: string;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  itemCount: number;
  subtotal: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function mergeCarts(localItems: CartItem[], remoteItems: CartItem[]): CartItem[] {
  const map = new Map<string, CartItem>();
  for (const item of remoteItems) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of localItems) {
    if (!item || !item.id) continue;
    const existing = map.get(item.id);
    if (existing) {
      map.set(item.id, {
        ...existing,
        quantity: Math.min(Math.max(existing.quantity, item.quantity), item.stock || 99),
      });
    } else {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const syncedUidRef = useRef<string | null>(null);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("kb_cart_items");
      if (saved) {
        setCart(JSON.parse(saved));
      }
    } catch {
      // Ignore parse errors
    }
    setIsLoaded(true);
  }, []);

  // Merge Firestore cart when user signs in
  useEffect(() => {
    if (!isLoaded) return;
    if (!user) {
      syncedUidRef.current = null;
      return;
    }
    if (syncedUidRef.current === user.uid) return;
    syncedUidRef.current = user.uid;

    (async () => {
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        const remoteItems = snap.exists() && Array.isArray(snap.data().cartItems)
          ? (snap.data().cartItems as CartItem[])
          : [];
        setCart((local) => {
          const merged = mergeCarts(local, remoteItems);
          try {
            localStorage.setItem("kb_cart_items", JSON.stringify(merged));
          } catch {
            // ignore
          }
          setDoc(
            doc(db, "users", user.uid),
            { cartItems: merged, updatedAt: serverTimestamp() },
            { merge: true }
          ).catch(() => {});
          return merged;
        });
      } catch {
        // Ignore offline error
      }
    })();
  }, [user, isLoaded]);

  // Save to localStorage & Firestore when cart changes
  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem("kb_cart_items", JSON.stringify(cart));
    } catch {
      // Storage might be full or disabled
    }

    if (user && syncedUidRef.current === user.uid) {
      setDoc(
        doc(db, "users", user.uid),
        { cartItems: cart, updatedAt: serverTimestamp() },
        { merge: true }
      ).catch(() => {});
    }
  }, [cart, isLoaded, user]);

  const addToCart = (product: Omit<CartItem, "quantity">, quantity = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        const newQty = Math.min(existing.quantity + quantity, product.stock || 99);
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prev, { ...product, quantity: Math.min(quantity, product.stock || 99) }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === productId) {
          const validQty = Math.min(quantity, item.stock || 99);
          return { ...item, quantity: validQty };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const itemCount = cart.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cart.reduce((total, item) => total + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        itemCount,
        subtotal,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
