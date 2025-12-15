// frontend/src/app/[tienda]/pedido/[id]/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  CheckCircle, 
  Clock, 
  MapPin, 
  Package, 
  CreditCard,
  Upload,
  AlertCircle,
  Phone,
  Mail,
  Home
} from 'lucide-react';
import api from '@/lib/api';
import type { Pedido } from '@/lib/api';

export default function PedidoPage() {
  const router = useRouter();
  const params = useParams();
  const pedidoId = params.id as string;
  const tiendaSlug = params.tienda as string;

  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  // Cargar pedido
  useEffect(() => {
    const loadPedido = async () => {
      try {
        const response = await api.pedidos.getById(pedidoId);
        if (response.success) {
          setPedido(response.data);
        } else {
          setError('Pedido no encontrado');
        }
      } catch (err: any) {
        setError(err.message || 'Error al cargar pedido');
      } finally {
        setLoading(false);
      }
    };

    loadPedido();
  }, [pedidoId]);

  // Handler para subir comprobante
  const handleUploadComprobante = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // 1. Subir imagen a Cloudinary
      const uploadResponse = await api.upload.imagen(file);
      
      if (uploadResponse.success) {
        // 2. Registrar comprobante en el pedido
        const response = await api.pedidos.subirComprobante(
          pedidoId,
          uploadResponse.data.url,
          uploadResponse.data.cloudinary_id
        );

        if (response.success) {
          setPedido(response.data);
          alert('Comprobante subido exitosamente. El vendedor verificará tu pago.');
        }
      }
    } catch (err: any) {
      alert(err.message || 'Error al subir comprobante');
    } finally {
      setUploading(false);
    }
  };

  // Estados
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  if (error || !pedido) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="p-8 text-center space-y-4">
            <AlertCircle className="w-16 h-16 mx-auto text-red-500" />
            <h2 className="text-2xl font-bold">Error</h2>
            <p className="text-slate-600">{error}</p>
            <Button onClick={() => router.push(`/${tiendaSlug}`)}>
              Volver a la tienda
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Badges de estado
  const estadoPagoBadge = {
    pendiente: { color: 'bg-yellow-100 text-yellow-800', text: 'Pago Pendiente' },
    verificando: { color: 'bg-blue-100 text-blue-800', text: 'Verificando Pago' },
    pagado: { color: 'bg-green-100 text-green-800', text: 'Pagado' },
    rechazado: { color: 'bg-red-100 text-red-800', text: 'Pago Rechazado' },
  }[pedido.estado_pago];

  const estadoPedidoBadge = {
    nuevo: { color: 'bg-blue-100 text-blue-800', text: 'Nuevo' },
    confirmado: { color: 'bg-purple-100 text-purple-800', text: 'Confirmado' },
    preparando: { color: 'bg-indigo-100 text-indigo-800', text: 'Preparando' },
    enviado: { color: 'bg-cyan-100 text-cyan-800', text: 'Enviado' },
    entregado: { color: 'bg-green-100 text-green-800', text: 'Entregado' },
    cancelado: { color: 'bg-red-100 text-red-800', text: 'Cancelado' },
  }[pedido.estado_pedido];

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.push(`/${tiendaSlug}`)}
            className="mb-4"
          >
            ← Volver a la tienda
          </Button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Pedido #{pedido._id.slice(-6).toUpperCase()}</h1>
              <p className="text-slate-600">
                Creado el {new Date(pedido.createdAt).toLocaleDateString('es-PE', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
        </div>

        {/* Badges de Estado */}
        <div className="flex gap-3 mb-6">
          <Badge className={estadoPagoBadge.color}>
            {estadoPagoBadge.text}
          </Badge>
          <Badge className={estadoPedidoBadge.color}>
            {estadoPedidoBadge.text}
          </Badge>
        </div>

        {/* Alerta de Pago Pendiente */}
        {pedido.estado_pago === 'pendiente' && (
          <Alert className="mb-6 bg-yellow-50 border-yellow-200">
            <Clock className="h-4 w-4" />
            <AlertDescription>
              <strong>Acción requerida:</strong> Realiza el pago y sube tu comprobante para que el vendedor pueda procesar tu pedido.
            </AlertDescription>
          </Alert>
        )}

        {/* Alerta de Verificación */}
        {pedido.estado_pago === 'verificando' && (
          <Alert className="mb-6 bg-blue-50 border-blue-200">
            <Clock className="h-4 w-4" />
            <AlertDescription>
              <strong>En verificación:</strong> El vendedor está verificando tu pago. Te notificaremos cuando sea confirmado.
            </AlertDescription>
          </Alert>
        )}

        {/* Método de Pago y QR */}
        {(pedido.metodo_pago === 'yape_qr' || pedido.metodo_pago === 'plin_qr') && pedido.estado_pago !== 'pagado' && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Instrucciones de Pago
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-6 rounded-lg text-center">
                <div className="mb-4">
                  <div className="inline-block p-4 bg-white rounded-lg shadow-lg">
                    <div className="w-48 h-48 bg-slate-200 rounded-lg flex items-center justify-center">
                      <div className="text-center">
                        <Package className="w-16 h-16 mx-auto text-slate-400 mb-2" />
                        <p className="text-sm text-slate-600">QR de {pedido.metodo_pago === 'yape_qr' ? 'Yape' : 'Plin'}</p>
                        <p className="text-xs text-slate-500 mt-2">El vendedor te enviará el QR</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <p className="font-bold text-2xl text-pink-600">
                    S/ {pedido.total.toFixed(2)}
                  </p>
                  <p className="text-sm text-slate-600">
                    Monto total a pagar
                  </p>
                </div>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  <strong>Pasos:</strong>
                  <ol className="list-decimal list-inside mt-2 space-y-1">
                    <li>El vendedor te contactará para enviarte el QR de pago</li>
                    <li>Escanea el QR con tu app de {pedido.metodo_pago === 'yape_qr' ? 'Yape' : 'Plin'}</li>
                    <li>Realiza el pago de S/ {pedido.total.toFixed(2)}</li>
                    <li>Sube tu comprobante de pago aquí abajo</li>
                  </ol>
                </AlertDescription>
              </Alert>

              {/* Upload Comprobante */}
              {!pedido.comprobante_pago_url && (
                <div>
                  <Label className="block mb-2 font-semibold">Subir Comprobante de Pago</Label>
                  <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 text-center hover:border-pink-400 transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadComprobante}
                      disabled={uploading}
                      className="hidden"
                      id="comprobante-upload"
                    />
                    <label htmlFor="comprobante-upload" className="cursor-pointer">
                      <Upload className="w-12 h-12 mx-auto text-slate-400 mb-2" />
                      <p className="font-medium">
                        {uploading ? 'Subiendo...' : 'Haz clic para subir tu comprobante'}
                      </p>
                      <p className="text-sm text-slate-500">
                        PNG, JPG hasta 10MB
                      </p>
                    </label>
                  </div>
                </div>
              )}

              {/* Comprobante Subido */}
              {pedido.comprobante_pago_url && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <div className="flex-1">
                      <p className="font-semibold text-green-800">Comprobante subido</p>
                      <p className="text-sm text-green-600">El vendedor verificará tu pago</p>
                    </div>
                  </div>
                  <img
                    src={pedido.comprobante_pago_url}
                    alt="Comprobante"
                    className="mt-3 rounded-lg max-h-48 mx-auto"
                  />
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          
          {/* Productos */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="w-5 h-5" />
                Productos ({pedido.productos.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {pedido.productos.map((item) => (
                <div key={item.producto_id} className="flex gap-3 pb-3 border-b last:border-0">
                  <img
                    src={item.imagen}
                    alt={item.nombre}
                    className="w-16 h-16 object-cover rounded"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-2">{item.nombre}</p>
                    <p className="text-sm text-slate-500">Cantidad: {item.cantidad}</p>
                  </div>
                  <p className="font-semibold whitespace-nowrap">
                    S/ {item.subtotal.toFixed(2)}
                  </p>
                </div>
              ))}

              <div className="pt-3 space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>S/ {pedido.subtotal.toFixed(2)}</span>
                </div>
                {pedido.descuento > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Descuento</span>
                    <span>-S/ {pedido.descuento.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-lg border-t pt-2">
                  <span>Total</span>
                  <span className="text-pink-600">S/ {pedido.total.toFixed(2)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Información de Contacto y Envío */}
          <div className="space-y-6">
            
            {/* Datos del Cliente */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  Datos de Contacto
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-slate-500">Nombre</p>
                  <p className="font-medium">{pedido.cliente.nombre}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Email</p>
                  <p className="font-medium">{pedido.cliente.email}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500">Teléfono</p>
                  <p className="font-medium">{pedido.cliente.telefono}</p>
                </div>
              </CardContent>
            </Card>

            {/* Dirección de Envío */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5" />
                  Dirección de Envío
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-medium">{pedido.cliente.direccion.calle}</p>
                <p className="text-slate-600">
                  {pedido.cliente.direccion.distrito}, {pedido.cliente.direccion.ciudad}
                </p>
                {pedido.cliente.direccion.referencia && (
                  <p className="text-sm text-slate-500 mt-2">
                    <strong>Referencia:</strong> {pedido.cliente.direccion.referencia}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Notas */}
            {pedido.notas && (
              <Card>
                <CardHeader>
                  <CardTitle>Notas Adicionales</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-slate-600">{pedido.notas}</p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Ayuda */}
        <Card className="mt-6">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <AlertCircle className="w-6 h-6 text-blue-600 flex-shrink-0" />
              <div>
                <h3 className="font-semibold mb-1">¿Necesitas ayuda?</h3>
                <p className="text-sm text-slate-600">
                  Si tienes alguna duda sobre tu pedido, el vendedor se contactará contigo pronto. 
                  Revisa tu email y WhatsApp.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Label component (si no existe)
function Label({ children, className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={`text-sm font-medium ${className}`} {...props}>
      {children}
    </label>
  );
}