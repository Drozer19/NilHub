// frontend/src/components/carrito/CartDrawer.tsx

'use client';

import { useRouter } from 'next/navigation';
import { X, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { CartItem } from './CartItem';

/**
 * Drawer lateral del carrito de compras
 */
export function CartDrawer() {
  const router = useRouter();
  const { 
    items, 
    itemsCount, 
    subtotal, 
    isOpen, 
    tiendaSlug,  // ← USAR DEL CONTEXTO
    closeCart, 
    updateQuantity, 
    removeItem 
  } = useCart();

  const handleCheckout = () => {
    closeCart();
    
    if (tiendaSlug) {
      router.push(`/${tiendaSlug}/checkout`);
    } else {
      alert('Error: No se pudo determinar la tienda');
    }
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
        onClick={closeCart}
      />

      {/* Drawer */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-background shadow-2xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between border-b px-6 py-4">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              <h2 className="text-lg font-semibold">
                Carrito ({itemsCount} {itemsCount === 1 ? 'producto' : 'productos'})
              </h2>
            </div>
            <Button variant="ghost" size="sm" onClick={closeCart} className="h-8 w-8 p-0">
              <X className="h-5 w-5" />
            </Button>
          </div>

          {/* Items */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                <ShoppingBag className="h-16 w-16 text-muted-foreground/50" />
                <div>
                  <p className="font-medium text-muted-foreground">Tu carrito está vacío</p>
                  <p className="text-sm text-muted-foreground">
                    Agrega productos para continuar
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <CartItem
                    key={item.producto._id}
                    item={item}
                    onUpdateQuantity={updateQuantity}
                    onRemove={removeItem}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {items.length > 0 && (
            <div className="border-t px-6 py-4">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-lg font-semibold">Subtotal</span>
                <span className="text-2xl font-bold text-primary">
                  S/ {subtotal.toFixed(2)}
                </span>
              </div>
              <Button onClick={handleCheckout} size="lg" className="w-full">
                Proceder al Pago
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">
                Los gastos de envío se calculan en el checkout
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}