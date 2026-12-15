'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useToast } from '@/components/ui/toast';
import type { CartDTO } from '@/types/domain';

interface CartContextValue {
  cart: CartDTO | null;
  loading: boolean;
  mutating: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addItem: (
    productId: string,
    variantId: string,
    quantity?: number,
    options?: AddItemOptions
  ) => Promise<boolean>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  updateShipping: (city: string) => Promise<void>;
}

export interface AddItemOptions {
  /** Open the bag drawer after adding (default true). The lookbook animates into the bag icon instead. */
  openDrawer?: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { toast } = useToast();

  const refreshCart = useCallback(async () => {
    try {
      const res = await fetch('/api/cart', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { cart: CartDTO };
        setCart(data.cart);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const addItem = useCallback(
    async (productId: string, variantId: string, quantity = 1, options?: AddItemOptions) => {
      setMutating(true);
      try {
        const res = await fetch('/api/cart/items', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, variantId, quantity }),
        });
        const data = (await res.json()) as { cart?: CartDTO; error?: string };
        if (!res.ok || !data.cart) {
          toast({
            title: 'Could not add to bag',
            description: data.error || 'Please verify stock availability.',
            tone: 'error',
          });
          return false;
        }
        setCart(data.cart);
        if (options?.openDrawer !== false) setDrawerOpen(true);
        toast({
          title: 'Added to shopping bag',
          description: 'Your selection is saved and ready for checkout.',
          tone: 'success',
        });
        return true;
      } catch {
        toast({
          title: 'Network error',
          description: 'Unable to update your shopping bag right now.',
          tone: 'error',
        });
        return false;
      } finally {
        setMutating(false);
      }
    },
    [toast]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      setMutating(true);
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ quantity }),
        });
        const data = (await res.json()) as { cart?: CartDTO; error?: string };
        if (!res.ok || !data.cart) {
          toast({
            title: 'Quantity limit',
            description: data.error || 'Could not update item quantity.',
            tone: 'error',
          });
          return;
        }
        setCart(data.cart);
      } finally {
        setMutating(false);
      }
    },
    [toast]
  );

  const removeItem = useCallback(
    async (itemId: string) => {
      setMutating(true);
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: 'DELETE',
        });
        const data = (await res.json()) as { cart?: CartDTO };
        if (res.ok && data.cart) {
          setCart(data.cart);
        }
      } finally {
        setMutating(false);
      }
    },
    []
  );

  const updateShipping = useCallback(async (city: string) => {
    setMutating(true);
    try {
      const res = await fetch('/api/cart/shipping', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city }),
      });
      const data = (await res.json()) as { cart?: CartDTO };
      if (res.ok && data.cart) {
        setCart(data.cart);
      }
    } finally {
      setMutating(false);
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        mutating,
        drawerOpen,
        openDrawer,
        closeDrawer,
        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        updateShipping,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
