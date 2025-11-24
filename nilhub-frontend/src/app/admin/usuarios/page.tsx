// nilhub-frontend/src/app/admin/usuarios/page.tsx
'use client';

import { useState, useEffect } from 'react';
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
  Users, 
  Search, 
  Trash2, 
  Shield, 
  Store,
  Check,
  X,
  Loader2,
  ChevronLeft,
  ChevronRight,
  UserCog
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import api from '@/lib/api';

interface Usuario {
  _id: string;
  nombre: string;
  email: string;
  rol: 'vendedor' | 'admin';
  activo: boolean;
  createdAt: string;
  tienda?: {
    _id: string;
    nombre: string;
    slug: string;
  };
}

export default function UsuariosPage() {
  // Estados
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Filtros
  const [busqueda, setBusqueda] = useState('');
  const [rolFiltro, setRolFiltro] = useState('todos');
  
  // Paginación
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  
  // Diálogos
  const [usuarioAEliminar, setUsuarioAEliminar] = useState<Usuario | null>(null);
  const [usuarioACambiarRol, setUsuarioACambiarRol] = useState<Usuario | null>(null);

  // Cargar usuarios
  useEffect(() => {
    cargarUsuarios();
  }, [page, rolFiltro]);

  const cargarUsuarios = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await api.admin.getUsuarios({
        rol: rolFiltro,
        buscar: busqueda,
        page,
        limit: 20
      });
      
      // ✅ Acceso directo a las propiedades de PaginatedResponse
      if (response.success) {
        setUsuarios(response.data);
        setTotal(response.total);
        setTotalPages(response.pages);
      }
    } catch (err: any) {
      console.error('❌ Error al cargar usuarios:', err);
      setError(err.message || 'Error al cargar usuarios');
      setUsuarios([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBuscar = () => {
    setPage(1);
    cargarUsuarios();
  };

  const handleToggleActivo = async (usuario: Usuario) => {
    try {
      const response = await api.admin.toggleUsuario(usuario._id);
      if (response.success) {
        setSuccess(`Usuario ${response.data.activo ? 'activado' : 'desactivado'} exitosamente`);
        cargarUsuarios();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleEliminar = async () => {
    if (!usuarioAEliminar) return;
    
    try {
      const response = await api.admin.deleteUsuario(usuarioAEliminar._id);
      if (response.success) {
        setSuccess('Usuario eliminado exitosamente');
        setUsuarioAEliminar(null);
        cargarUsuarios();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message);
      setUsuarioAEliminar(null);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleCambiarRol = async (nuevoRol: 'vendedor' | 'admin') => {
    if (!usuarioACambiarRol) return;
    
    try {
      const response = await api.admin.cambiarRol(usuarioACambiarRol._id, nuevoRol);
      if (response.success) {
        setSuccess(`Rol cambiado a ${nuevoRol} exitosamente`);
        setUsuarioACambiarRol(null);
        cargarUsuarios();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (err: any) {
      setError(err.message);
      setUsuarioACambiarRol(null);
      setTimeout(() => setError(''), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          Gestión de Usuarios
        </h1>
        <p className="text-slate-600 mt-1">
          Administra todos los usuarios de la plataforma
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
                placeholder="Buscar por nombre o email..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleBuscar()}
              />
            </div>
            
            <Select value={rolFiltro} onValueChange={setRolFiltro}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Filtrar por rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos los roles</SelectItem>
                <SelectItem value="vendedor">Vendedores</SelectItem>
                <SelectItem value="admin">Administradores</SelectItem>
              </SelectContent>
            </Select>

            <Button onClick={handleBuscar} className="gap-2">
              <Search className="h-4 w-4" />
              Buscar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Tabla de usuarios */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Users className="h-5 w-5" />
              Usuarios ({total})
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
            </div>
          ) : usuarios.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              No se encontraron usuarios
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Usuario</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Rol</TableHead>
                      <TableHead>Tienda</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Fecha registro</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {usuarios.map((usuario) => (
                      <TableRow key={usuario._id}>
                        <TableCell className="font-medium">
                          {usuario.nombre}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {usuario.email}
                        </TableCell>
                        <TableCell>
                          {usuario.rol === 'admin' ? (
                            <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                              <Shield className="h-3 w-3 mr-1" />
                              Admin
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <Store className="h-3 w-3 mr-1" />
                              Vendedor
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {usuario.tienda ? (
                            <span className="text-sm text-slate-600">
                              {usuario.tienda.nombre}
                            </span>
                          ) : (
                            <span className="text-sm text-slate-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {usuario.activo ? (
                            <Badge className="bg-green-100 text-green-700 border-green-200">
                              <Check className="h-3 w-3 mr-1" />
                              Activo
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <X className="h-3 w-3 mr-1" />
                              Inactivo
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          {new Date(usuario.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleToggleActivo(usuario)}
                            >
                              {usuario.activo ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setUsuarioACambiarRol(usuario)}
                            >
                              <UserCog className="h-4 w-4" />
                            </Button>
                            
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setUsuarioAEliminar(usuario)}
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
      <AlertDialog open={!!usuarioAEliminar} onOpenChange={() => setUsuarioAEliminar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar usuario?</AlertDialogTitle>
            <AlertDialogDescription>
              Estás por eliminar a <strong>{usuarioAEliminar?.nombre}</strong>.
              {usuarioAEliminar?.tienda && (
                <> También se eliminará su tienda y todos sus productos.</>
              )}
              {' '}Esta acción no se puede deshacer.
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

      {/* Diálogo cambiar rol */}
      <AlertDialog open={!!usuarioACambiarRol} onOpenChange={() => setUsuarioACambiarRol(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cambiar rol de usuario</AlertDialogTitle>
            <AlertDialogDescription>
              Selecciona el nuevo rol para <strong>{usuarioACambiarRol?.nombre}</strong>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-4 py-4">
            <Button
              className="flex-1"
              variant={usuarioACambiarRol?.rol === 'vendedor' ? 'default' : 'outline'}
              onClick={() => handleCambiarRol('vendedor')}
            >
              <Store className="h-4 w-4 mr-2" />
              Vendedor
            </Button>
            <Button
              className="flex-1"
              variant={usuarioACambiarRol?.rol === 'admin' ? 'default' : 'outline'}
              onClick={() => handleCambiarRol('admin')}
            >
              <Shield className="h-4 w-4 mr-2" />
              Admin
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}