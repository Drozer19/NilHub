// frontend/src/components/carrito/CartButton.tsx

'use client';

import { ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';

/**
 * Botón flotante del carrito con contador de items
 */
export function CartButton() {
  const { itemsCount, toggleCart } = useCart();

  if (itemsCount === 0) return null;

  return (
    <Button
      onClick={toggleCart}
      size="lg"
      className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-2xl"
    >
      <ShoppingCart className="h-6 w-6" />
      {itemsCount > 0 && (
        <span className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white">
          {itemsCount > 99 ? '99+' : itemsCount}
        </span>
      )}
    </Button>
  );
}