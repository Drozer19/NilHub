// nilhub-frontend/src/app/admin/tiendas/page.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Store, 
  Search, 
  Trash2, 
  ExternalLink,
  Check,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Package
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import api, { Tienda } from '@/lib/api';

// ✅ Interfaz con Omit
interface TiendaConStats extends Omit<Tienda, 'usuario_id'> {
  usuario_id: {
    _id: string;
    nombre: string;
    email: string;
  };
  productos_count?: number;
  productos_activos_count?: number;
}

export default function TiendasPage() {
  // Estados
  const [tiendas, setTiendas] = useState<TiendaConStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState('todas');
  
  // Paginación
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  
  // Diálogos
  const [tiendaAEliminar, setTiendaAEliminar] = useState<TiendaConStats | null>(null);

  // Cargar tiendas
  useEffect(() => {
    cargarTiendas();
  }, [page, estadoFiltro]);

  const cargarTiendas = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await api.admin.getTiendas({
        activa: estadoFiltro,
        buscar: busqueda,
        page,
        limit: 20
      });
      
      if (response.success) {
        // ✅ Usar unknown como paso intermedio
        setTiendas(response.data as unknown as TiendaConStats[]);
        setTotal(response.total);
        setTotalPages(response.pages);
      }
    } catch (err: any) {
      console.error('❌ Error al cargar tiendas:', err);
      setError(err.message || 'Error al cargar tiendas');
      setTiendas([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBuscar = () => {
    setPage(1);
    cargarTiendas();
  };

  const handleToggleActiva = async (tienda: TiendaConStats) => {
    try {
      const response = await api.admin.toggleTienda(tienda._id);
      if (response.success) {
        setSuccess(`Tienda ${response.data.activa ? 'activada' : 'desactivada'} exitosamente`);
        cargarTiendas();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleEliminar = async () => {
    if (!tiendaAEliminar) return;
    
    try {
      const response = await api.admin.deleteTienda(tiendaAEliminar._id);
      if (response.success) {
        setSuccess('Tienda y sus productos eliminados exitosamente');
        setTiendaAEliminar(null);
        cargarTiendas();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message);
      setTiendaAEliminar(null);
      setTimeout(() => setError(''), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
          Gestión de Tiendas
        </h1>
        <p className="text-slate-600 mt-1">
          Administra todas las tiendas de la plataforma
        </p>
      </div>

      {/* Alertas */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {success && (
        <Alert className="bg-green-50 border-green-200 text-green-800">
          <Check className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Search className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Input
                placeholder="Buscar por nombre o slug..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleBuscar()}
              />
            </div>
            
            <Select value={estadoFiltro} onValueChange={setEstadoFiltro}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas las tiendas</SelectItem>
                <SelectItem value="true">Activas</SelectItem>
                <SelectItem value="false">Inactivas</SelectItem>
              </SelectContent>
            </Select>

            <Button onClick={handleBuscar} className="gap-2">
              <Search className="h-4 w-4" />
              Buscar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de tiendas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Store className="h-5 w-5" />
              Tiendas ({total})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            </div>
          ) : tiendas.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No se encontraron tiendas
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tienda</TableHead>
                      <TableHead>Propietario</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead>Productos</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha creación</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {tiendas.map((tienda) => (
                      <TableRow key={tienda._id}>
                        <TableCell className="font-medium">
                          {tienda.nombre}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium text-sm">
                              {tienda.usuario_id?.nombre || 'N/A'}
                            </span>
                            <span className="text-xs text-slate-500">
                              {tienda.usuario_id?.email || 'N/A'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm text-slate-600">
                          {tienda.slug}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-slate-400" />
                            <span className="text-sm">
                              {tienda.productos_activos_count || 0} / {tienda.productos_count || 0}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {tienda.activa ? (
                            <Badge className="bg-green-100 text-green-700 border-green-200">
                              <Check className="h-3 w-3 mr-1" />
                              Activa
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <X className="h-3 w-3 mr-1" />
                              Inactiva
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {new Date(tienda.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              asChild
                            >
                              <Link href={`/${tienda.slug}`} target="_blank">
                                <ExternalLink className="h-4 w-4" />
                              </Link>
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleActiva(tienda)}
                            >
                              {tienda.activa ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setTiendaAEliminar(tienda)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Paginación */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-slate-600">
                    Página {page} de {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Diálogo eliminar */}
      <AlertDialog open={!!tiendaAEliminar} onOpenChange={() => setTiendaAEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar tienda?</AlertDialogTitle>
            <AlertDialogDescription>
              Estás por eliminar la tienda <strong>{tiendaAEliminar?.nombre}</strong> y 
              todos sus productos ({tiendaAEliminar?.productos_count || 0} productos).
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleEliminar} className="bg-red-600 hover:bg-red-700">
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}