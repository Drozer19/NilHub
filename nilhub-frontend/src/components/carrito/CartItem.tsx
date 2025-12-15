// frontend/src/components/carrito/CartItem.tsx

'use client';

import Image from 'next/image';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { CarritoItem } from '@/types';

interface CartItemProps {
  item: CarritoItem;
  onUpdateQuantity: (productoId: string, cantidad: number) => void;
  onRemove: (productoId: string) => void;
}

export function CartItem({ item, onUpdateQuantity, onRemove }: CartItemProps) {
  const { producto, cantidad } = item;
  const precio = producto.precio_oferta || producto.precio;
  const subtotal = precio * cantidad;
  const imagen = producto.imagenes[0]?.url || '/placeholder-product.png';

  return (
    <div className="flex gap-4 border-b pb-4">
      {/* Imagen */}
      <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg border">
        <Image
          src={imagen}
          alt={producto.nombre}
          fill
          className="object-cover"
          sizes="80px"
        />
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-2">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-medium text-sm line-clamp-2">{producto.nombre}</h3>
            {producto.precio_oferta && (
              <p className="text-xs text-muted-foreground line-through">
                S/ {producto.precio.toFixed(2)}
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRemove(producto._id)}
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>

        {/* Cantidad y precio */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onUpdateQuantity(producto._id, cantidad - 1)}
              disabled={cantidad <= 1}
              className="h-7 w-7 p-0"
            >
              <Minus className="h-3 w-3" />
            </Button>
            <span className="w-8 text-center text-sm font-medium">{cantidad}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onUpdateQuantity(producto._id, cantidad + 1)}
              disabled={cantidad >= producto.stock}
              className="h-7 w-7 p-0"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
          <p className="font-semibold">S/ {subtotal.toFixed(2)}</p>
        </div>

        {/* Advertencia de stock */}
        {cantidad >= producto.stock && (
          <p className="text-xs text-amber-600">Stock máximo alcanzado</p>
        )}
      </div>
    </div>
  );
}