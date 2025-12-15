// frontend/src/contexts/CartContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Producto, CarritoItem } from '@/types';

/**
 * @fileoverview Context del Carrito de Compras
 * Maneja el estado global del carrito usando localStorage
 */

interface CartContextType {
  items: CarritoItem[];
  itemsCount: number;
  subtotal: number;
  isOpen: boolean;
  tiendaSlug: string | null;  // ← AGREGAR
  addItem: (producto: Producto, cantidad?: number) => void;
  removeItem: (productoId: string) => void;
  updateQuantity: (productoId: string, cantidad: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  setTiendaSlug: (slug: string) => void;  // ← AGREGAR
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = 'nilhub_cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CarritoItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [tiendaSlug, setTiendaSlugState] = useState<string | null>(null); 

  // Hidratar desde localStorage al montar
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        setItems(JSON.parse(saved));
      }
    } catch (error) {
      console.error('Error al cargar carrito desde localStorage:', error);
    }
    setIsHydrated(true);
  }, []);

  // Guardar en localStorage cuando cambie
  useEffect(() => {
    if (isHydrated) {
      try {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
      } catch (error) {
        console.error('Error al guardar carrito en localStorage:', error);
      }
    }
  }, [items, isHydrated]);

  // ===================================
  // COMPUTED VALUES
  // ===================================

  const setTiendaSlug = (slug: string) => {  // ← AGREGAR
    setTiendaSlugState(slug);
    localStorage.setItem('nilhub_tienda_slug', slug);
  };

  const itemsCount = items.reduce((total, item) => total + item.cantidad, 0);

  const subtotal = items.reduce((total, item) => {
    const precio = item.producto.precio_oferta || item.producto.precio;
    return total + precio * item.cantidad;
  }, 0);

  // ===================================
  // ACTIONS
  // ===================================

  const addItem = (producto: Producto, cantidad: number = 1) => {
    setItems((prev) => {
      const existingItem = prev.find((item) => item.producto._id === producto._id);

      if (existingItem) {
        // Actualizar cantidad
        return prev.map((item) =>
          item.producto._id === producto._id
            ? { ...item, cantidad: Math.min(item.cantidad + cantidad, producto.stock) }
            : item
        );
      } else {
        // Agregar nuevo item
        return [...prev, { producto, cantidad: Math.min(cantidad, producto.stock) }];
      }
    });

    // Abrir carrito al agregar
    setIsOpen(true);
  };

  const removeItem = (productoId: string) => {
    setItems((prev) => prev.filter((item) => item.producto._id !== productoId));
  };

  const updateQuantity = (productoId: string, cantidad: number) => {
    if (cantidad <= 0) {
      removeItem(productoId);
      return;
    }

    setItems((prev) =>
      prev.map((item) => {
        if (item.producto._id === productoId) {
          return {
            ...item,
            cantidad: Math.min(cantidad, item.producto.stock),
          };
        }
        return item;
      })
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  useEffect(() => {
    const savedSlug = localStorage.getItem('nilhub_tienda_slug');
    if (savedSlug) {
      setTiendaSlugState(savedSlug);
    }
  }, []);


  const openCart = () => setIsOpen(true);
  const closeCart = () => setIsOpen(false);
  const toggleCart = () => setIsOpen((prev) => !prev);

  const value: CartContextType = {
    items,
    itemsCount,
    subtotal,
    isOpen,
    tiendaSlug,  // ← AGREGAR
    addItem,
    removeItem,
    updateQuantity,
    clearCart,
    openCart,
    closeCart,
    toggleCart,
    setTiendaSlug,  // ← AGREGAR
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart debe usarse dentro de CartProvider');
  }
  return context;
}