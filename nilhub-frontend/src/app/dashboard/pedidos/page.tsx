// frontend/src/app/dashboard/pedidos/page.tsx

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import api from '@/lib/api';
import type { Pedido } from '@/lib/api';
import {
  ShoppingBag,
  Search,
  Filter,
  AlertCircle,
  Loader2,
  Package,
  DollarSign,
  Clock,
  CheckCircle,
  Eye,
  TrendingUp,
} from 'lucide-react';

/**
 * @fileoverview Dashboard de Pedidos para Vendedores
 * Lista, filtra y gestiona todos los pedidos de la tienda
 */

// Helpers para badges de estado
const getEstadoPagoBadge = (estado: string) => {
  const variants = {
    pendiente: { color: 'bg-yellow-100 text-yellow-800 border-yellow-300', label: 'Pendiente' },
    verificando: { color: 'bg-blue-100 text-blue-800 border-blue-300', label: 'Verificando' },
    pagado: { color: 'bg-green-100 text-green-800 border-green-300', label: 'Pagado' },
    rechazado: { color: 'bg-red-100 text-red-800 border-red-300', label: 'Rechazado' },
  };
  return variants[estado as keyof typeof variants] || variants.pendiente;
};

const getEstadoPedidoBadge = (estado: string) => {
  const variants = {
    nuevo: { color: 'bg-blue-100 text-blue-800 border-blue-300', label: 'Nuevo' },
    confirmado: { color: 'bg-purple-100 text-purple-800 border-purple-300', label: 'Confirmado' },
    preparando: { color: 'bg-indigo-100 text-indigo-800 border-indigo-300', label: 'Preparando' },
    enviado: { color: 'bg-cyan-100 text-cyan-800 border-cyan-300', label: 'Enviado' },
    entregado: { color: 'bg-green-100 text-green-800 border-green-300', label: 'Entregado' },
    cancelado: { color: 'bg-red-100 text-red-800 border-red-300', label: 'Cancelado' },
  };
  return variants[estado as keyof typeof variants] || variants.nuevo;
};

// Card de estadística
function StatCard({ 
  icon: Icon, 
  title, 
  value, 
  color 
}: { 
  icon: any; 
  title: string; 
  value: string | number; 
  color: string;
}) {
  return (
    <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-600 font-medium">{title}</p>
            <p className="text-3xl font-bold mt-2">{value}</p>
          </div>
          <div className={`w-14 h-14 rounded-xl ${color} flex items-center justify-center`}>
            <Icon className="w-7 h-7 text-white" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Card de pedido individual
function PedidoCard({ pedido, onClick }: { pedido: Pedido; onClick: () => void }) {
  const estadoPago = getEstadoPagoBadge(pedido.estado_pago);
  const estadoPedido = getEstadoPedidoBadge(pedido.estado_pedido);

  return (
    <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20 hover:border-pink-300/50 hover:shadow-xl transition-all cursor-pointer"
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          {/* Info principal */}
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                #{pedido._id.slice(-6)}
              </div>
              <div>
                <p className="font-bold text-lg">{pedido.cliente.nombre}</p>
                <p className="text-sm text-slate-500">{pedido.cliente.email}</p>
              </div>
            </div>

            {/* Productos */}
            <div className="flex flex-wrap gap-2">
              {pedido.productos.slice(0, 3).map((prod, idx) => (
                <Badge key={idx} variant="outline" className="text-xs">
                  {prod.cantidad}x {prod.nombre}
                </Badge>
              ))}
              {pedido.productos.length > 3 && (
                <Badge variant="outline" className="text-xs">
                  +{pedido.productos.length - 3} más
                </Badge>
              )}
            </div>

            {/* Fecha */}
            <p className="text-xs text-slate-500">
              {new Date(pedido.createdAt).toLocaleString('es-PE', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>

          {/* Info lateral */}
          <div className="space-y-3 text-right">
            {/* Total */}
            <div>
              <p className="text-sm text-slate-600">Total</p>
              <p className="text-2xl font-bold text-pink-600">
                S/ {pedido.total.toFixed(2)}
              </p>
            </div>

            {/* Estados */}
            <div className="space-y-2">
              <Badge className={`${estadoPago.color} border`}>
                {estadoPago.label}
              </Badge>
              <Badge className={`${estadoPedido.color} border block`}>
                {estadoPedido.label}
              </Badge>
            </div>

            {/* Botón ver */}
            <Button size="sm" variant="outline" className="w-full">
              <Eye className="w-4 h-4 mr-2" />
              Ver Detalle
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PedidosPage() {
  const router = useRouter();

  // Estados
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    nuevos: 0,
    confirmados: 0,
    pagados: 0,
    pendientesPago: 0,
    ventas_totales: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filtros
  const [filtroEstadoPago, setFiltroEstadoPago] = useState<string>('');
  const [filtroEstadoPedido, setFiltroEstadoPedido] = useState<string>('');
  const [busqueda, setBusqueda] = useState('');

  // Cargar datos
  useEffect(() => {
    cargarDatos();
  }, [filtroEstadoPago, filtroEstadoPedido]);

  const cargarDatos = async () => {
    setLoading(true);
    setError('');

    try {
      // Cargar estadísticas
      const statsResponse = await api.pedidos.getEstadisticas();
      setStats(statsResponse.data);

      // Cargar pedidos
      const params: any = {};
      if (filtroEstadoPago) params.estado_pago = filtroEstadoPago;
      if (filtroEstadoPedido) params.estado_pedido = filtroEstadoPedido;

      const pedidosResponse = await api.pedidos.getMisPedidos(params);
      setPedidos(pedidosResponse.data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar pedidos');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar por búsqueda local
  const pedidosFiltrados = pedidos.filter((pedido) => {
    if (!busqueda) return true;
    const termino = busqueda.toLowerCase();
    return (
      pedido._id.includes(termino) ||
      pedido.cliente.nombre.toLowerCase().includes(termino) ||
      pedido.cliente.email.toLowerCase().includes(termino) ||
      pedido.cliente.telefono.includes(termino)
    );
  });

  // ===================================
  // RENDER
  // ===================================

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 py-8">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Gestión de Pedidos
          </h1>
          <p className="text-slate-600">
            Administra todos los pedidos de tu tienda
          </p>
        </div>

        {/* Estadísticas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon={ShoppingBag}
            title="Total Pedidos"
            value={stats.total}
            color="bg-gradient-to-br from-blue-500 to-blue-600"
          />
          <StatCard
            icon={Clock}
            title="Nuevos"
            value={stats.nuevos}
            color="bg-gradient-to-br from-yellow-500 to-orange-600"
          />
          <StatCard
            icon={CheckCircle}
            title="Pagados"
            value={stats.pagados}
            color="bg-gradient-to-br from-green-500 to-emerald-600"
          />
          <StatCard
            icon={DollarSign}
            title="Ventas Totales"
            value={`S/ ${stats.ventas_totales.toFixed(2)}`}
            color="bg-gradient-to-br from-pink-500 to-purple-600"
          />
        </div>

        {/* Filtros */}
        <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20 mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Búsqueda */}
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Buscar por nombre, email, teléfono o ID..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Filtro Estado Pago */}
              <Select value={filtroEstadoPago} onValueChange={setFiltroEstadoPago}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado de Pago" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todos</SelectItem>
                  <SelectItem value="pendiente">Pendiente</SelectItem>
                  <SelectItem value="verificando">Verificando</SelectItem>
                  <SelectItem value="pagado">Pagado</SelectItem>
                  <SelectItem value="rechazado">Rechazado</SelectItem>
                </SelectContent>
              </Select>

              {/* Filtro Estado Pedido */}
              <Select value={filtroEstadoPedido} onValueChange={setFiltroEstadoPedido}>
                <SelectTrigger>
                  <SelectValue placeholder="Estado de Pedido" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Todos</SelectItem>
                  <SelectItem value="nuevo">Nuevo</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="preparando">Preparando</SelectItem>
                  <SelectItem value="enviado">Enviado</SelectItem>
                  <SelectItem value="entregado">Entregado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Error */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-pink-600" />
          </div>
        )}

        {/* Lista de Pedidos */}
        {!loading && pedidosFiltrados.length > 0 && (
          <div className="space-y-4">
            {pedidosFiltrados.map((pedido) => (
              <PedidoCard
                key={pedido._id}
                pedido={pedido}
                onClick={() => router.push(`/dashboard/pedidos/${pedido._id}`)}
              />
            ))}
          </div>
        )}

        {/* Estado vacío */}
        {!loading && pedidosFiltrados.length === 0 && (
          <Card className="bg-white/60 backdrop-blur-md border-2 border-white/20">
            <CardContent className="p-12 text-center">
              <Package className="w-16 h-16 mx-auto text-slate-400 mb-4" />
              <h3 className="text-xl font-bold text-slate-700 mb-2">
                No hay pedidos
              </h3>
              <p className="text-slate-500">
                {busqueda || filtroEstadoPago || filtroEstadoPedido
                  ? 'No se encontraron pedidos con los filtros aplicados'
                  : 'Aún no tienes pedidos en tu tienda'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}