'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart } from '@/contexts/CartContext';
import api from '@/lib/api';
import { CheckCircle, AlertCircle, Loader2, ShoppingBag, MapPin, CreditCard, FileText } from 'lucide-react';

/**
 * @fileoverview Página de checkout para finalizar compra
 * Recopila datos del cliente y crea el pedido
 */

export default function CheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const tiendaSlug = params.tienda as string;
  const { items, subtotal, clearCart } = useCart();

  // ===================================
  // ESTADOS DEL FORMULARIO
  // ===================================

  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    calle: '',
    distrito: '',
    ciudad: 'Lima',
    referencia: '',
    metodoPago: 'yape_qr' as 'yape_qr' | 'plin_qr' | 'mercadopago',
    notas: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [pedidoId, setPedidoId] = useState('');

  // ===================================
  // VALIDACIÓN: REDIRIGIR SI CARRITO VACÍO
  // ===================================

  useEffect(() => {
    if (items.length === 0 && !success) {
      router.push(`/${tiendaSlug}`);
    }
  }, [items, router, tiendaSlug, success]);

  // ===================================
  // HANDLERS
  // ===================================

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // 1. Obtener tienda_id desde el slug
      const tiendaResponse = await api.tiendas.getBySlug(tiendaSlug);
      const tienda = tiendaResponse.data;

      // 2. Preparar datos del cliente
      const datosCliente = {
        nombre: formData.nombre,
        email: formData.email,
        telefono: formData.telefono,
        direccion: {
          calle: formData.calle,
          distrito: formData.distrito,
          ciudad: formData.ciudad,
          referencia: formData.referencia || undefined,
        },
      };

      // 3. Preparar productos
      const productos = items.map((item) => ({
        producto_id: item.producto._id,
        cantidad: item.cantidad,
      }));

      // 4. Crear pedido
      const pedidoResponse = await api.pedidos.crear({
        tienda_id: tienda._id,
        cliente: datosCliente,
        productos,
        metodo_pago: formData.metodoPago,
        notas: formData.notas || undefined,
      });

      // 5. Limpiar carrito y mostrar éxito
      clearCart();
      setPedidoId(pedidoResponse.data._id);
      setSuccess(true);

      // 6. Redirigir a la página de confirmación
      setTimeout(() => {
        router.push(`/${tiendaSlug}/pedido/${pedidoResponse.data._id}`);
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Error al procesar el pedido');
    } finally {
      setLoading(false);
    }
  };

  // ===================================
  // RENDER: VISTA DE ÉXITO
  // ===================================

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full bg-white/80 backdrop-blur-xl border-2 border-white/20 shadow-2xl">
          <CardContent className="p-8 text-center space-y-6">
            {/* Ícono de éxito */}
            <div className="relative">
              <div className="absolute inset-0 bg-green-500/20 rounded-full blur-3xl scale-150" />
              <div className="relative w-24 h-24 mx-auto bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                <CheckCircle className="w-12 h-12 text-white" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-3xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                ¡Pedido Creado!
              </h2>
              <p className="text-slate-600">
                Número de pedido: <span className="font-mono font-bold">#{pedidoId.slice(-6)}</span>
              </p>
            </div>

            <p className="text-slate-600 leading-relaxed">
              Revisa tu correo para los detalles del pedido. Te redirigiremos en un momento...
            </p>

            <Loader2 className="w-6 h-6 animate-spin mx-auto text-pink-600" />
          </CardContent>
        </Card>
      </div>
    );
  }

  // ===================================
  // RENDER: FORMULARIO DE CHECKOUT
  // ===================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 py-12">
      {/* Background animado */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 -left-4 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob" />
        <div className="absolute top-0 -right-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-2000" />
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-blue-300 rounded-full mix-blend-multiply filter blur-xl opacity-20 animate-blob animation-delay-4000" />
      </div>

      <div className="container mx-auto px-4 max-w-6xl relative">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Finalizar Compra
          </h1>
          <p className="text-slate-600">
            Completa tus datos para recibir tu pedido
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* ===================================
              FORMULARIO (2/3)
              =================================== */}
          <div className="lg:col-span-2 space-y-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Error Alert */}
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* SECCIÓN 1: DATOS DE CONTACTO */}
              <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingBag className="h-5 w-5 text-pink-600" />
                    Datos de Contacto
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="nombre">Nombre completo *</Label>
                      <Input
                        id="nombre"
                        name="nombre"
                        value={formData.nombre}
                        onChange={handleChange}
                        required
                        placeholder="Juan Pérez"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="telefono">Teléfono *</Label>
                      <Input
                        id="telefono"
                        name="telefono"
                        type="tel"
                        value={formData.telefono}
                        onChange={handleChange}
                        required
                        pattern="[0-9]{9,15}"
                        placeholder="987654321"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Correo electrónico *</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="juan@example.com"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* SECCIÓN 2: DIRECCIÓN DE ENVÍO */}
              <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-purple-600" />
                    Dirección de Envío
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="calle">Dirección *</Label>
                    <Input
                      id="calle"
                      name="calle"
                      value={formData.calle}
                      onChange={handleChange}
                      required
                      placeholder="Av. Principal 123, Dpto 456"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="distrito">Distrito *</Label>
                      <Input
                        id="distrito"
                        name="distrito"
                        value={formData.distrito}
                        onChange={handleChange}
                        required
                        placeholder="Miraflores"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ciudad">Ciudad *</Label>
                      <Input
                        id="ciudad"
                        name="ciudad"
                        value={formData.ciudad}
                        onChange={handleChange}
                        required
                        placeholder="Lima"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="referencia">Referencia (opcional)</Label>
                    <Input
                      id="referencia"
                      name="referencia"
                      value={formData.referencia}
                      onChange={handleChange}
                      placeholder="Casa blanca, cerca del parque"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* SECCIÓN 3: MÉTODO DE PAGO */}
              <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-blue-600" />
                    Método de Pago
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={formData.metodoPago}
                    onValueChange={(value) =>
                      setFormData({ ...formData, metodoPago: value as any })
                    }
                  >
                    <div className="space-y-3">
                      {/* Yape QR */}
                      <div className="flex items-center space-x-3 p-4 border-2 border-white/50 rounded-lg hover:border-pink-300 transition-colors">
                        <RadioGroupItem value="yape_qr" id="yape" />
                        <Label htmlFor="yape" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                              Y
                            </div>
                            <div>
                              <p className="font-semibold">Yape</p>
                              <p className="text-sm text-slate-500">Pago con QR</p>
                            </div>
                          </div>
                        </Label>
                      </div>

                      {/* Plin QR */}
                      <div className="flex items-center space-x-3 p-4 border-2 border-white/50 rounded-lg hover:border-pink-300 transition-colors">
                        <RadioGroupItem value="plin_qr" id="plin" />
                        <Label htmlFor="plin" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">
                              P
                            </div>
                            <div>
                              <p className="font-semibold">Plin</p>
                              <p className="text-sm text-slate-500">Pago con QR</p>
                            </div>
                          </div>
                        </Label>
                      </div>

                      {/* Mercado Pago - Deshabilitado */}
                      <div className="flex items-center space-x-3 p-4 border-2 border-slate-200 rounded-lg bg-slate-50 opacity-60">
                        <RadioGroupItem value="mercadopago" id="mercadopago" disabled />
                        <Label htmlFor="mercadopago" className="flex-1">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold">
                              MP
                            </div>
                            <div>
                              <p className="font-semibold">Mercado Pago</p>
                              <p className="text-sm text-slate-500">Próximamente</p>
                            </div>
                          </div>
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>

              {/* SECCIÓN 4: NOTAS ADICIONALES */}
              <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-slate-600" />
                    Notas adicionales (opcional)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    name="notas"
                    value={formData.notas}
                    onChange={handleChange}
                    placeholder="Instrucciones especiales para el vendedor..."
                    rows={4}
                  />
                </CardContent>
              </Card>

              {/* BOTÓN DE ENVÍO */}
              <Button
                type="submit"
                size="lg"
                className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Procesando...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-5 w-5" />
                    Confirmar Pedido
                  </>
                )}
              </Button>
            </form>
          </div>

          {/* ===================================
              RESUMEN DEL PEDIDO (1/3)
              =================================== */}
          <div className="lg:col-span-1">
            <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20 sticky top-8">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5" />
                  Resumen del Pedido
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Lista de productos */}
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.producto._id} className="flex gap-3">
                      <img
                        src={item.producto.imagenes[0]?.url || '/placeholder-product.png'}
                        alt={item.producto.nombre}
                        className="w-16 h-16 object-cover rounded-lg"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm line-clamp-2">
                          {item.producto.nombre}
                        </p>
                        <p className="text-sm text-slate-500">
                          Cantidad: {item.cantidad}
                        </p>
                        <p className="text-sm font-semibold text-pink-600">
                          S/ {((item.producto.precio_oferta || item.producto.precio) * item.cantidad).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Subtotal</span>
                    <span className="font-semibold">S/ {subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600">Envío</span>
                    <span className="font-semibold">A calcular</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between">
                    <span className="font-bold text-lg">Total</span>
                    <span className="font-bold text-2xl text-pink-600">
                      S/ {subtotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <Alert className="bg-blue-50 border-blue-200">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800 text-xs">
                    El costo de envío se coordinará directamente con el vendedor
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}