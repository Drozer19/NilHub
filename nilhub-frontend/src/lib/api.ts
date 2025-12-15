// fronted/src/lib/api.ts
/**
 * @fileoverview Cliente de API para comunicación con el backend
 * Centraliza todas las peticiones HTTP
 * @module api
 */

import axios, { AxiosError } from "axios";

// ===================================
// CONFIGURACIÓN
// ===================================

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// ===================================
// INTERCEPTORES
// ===================================

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error("Error en interceptor de petición:", error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      console.warn("Sesión expirada - Redirigiendo a login");
      localStorage.removeItem("token");
      if (typeof window !== "undefined") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

// ===================================
// INTERFACES
// ===================================

export interface Usuario {
  _id: string;
  email: string;
  nombre: string;
  rol: "vendedor" | "admin";
  activo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  count: number;
  total: number;
  page: number;
  pages: number;
  error?: string;
  message?: string;
}

export interface Tienda {
  _id: string;
  usuario_id: string;
  nombre: string;
  slug: string;
  descripcion?: string;
  whatsapp: string;
  instagram?: string;
  facebook?: string;
  logo_url?: string;
  banner_url?: string;
  color_tema?: string;
  activa: boolean;
  total_productos: number;
  createdAt: string;
  updatedAt: string;
}

export interface Producto {
  _id: string;
  tienda_id: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  marca?: string;
  precio: number;
  precio_oferta?: number;
  stock: number;
  hay_stock: boolean;
  imagenes: Array<{
    url: string;
    cloudinary_id: string;
  }>;
  ingredientes?: string;
  peso?: string;
  activo: boolean;
  vistas: number;
  clicks_whatsapp: number;
  createdAt: string;
  updatedAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error?: string;
  message?: string;
}

// PEDIDOS
export interface Pedido {
  _id: string;
  tienda_id: string;
  cliente: {
    nombre: string;
    email: string;
    telefono: string;
    direccion: {
      calle: string;
      distrito: string;
      ciudad: string;
      referencia?: string;
    };
  };
  productos: PedidoProducto[];
  subtotal: number;
  descuento: number;
  total: number;
  metodo_pago: 'yape_qr' | 'plin_qr' | 'mercadopago';
  estado_pago: 'pendiente' | 'verificando' | 'pagado' | 'rechazado';
  estado_pedido: 'nuevo' | 'confirmado' | 'preparando' | 'enviado' | 'entregado' | 'cancelado';
  comprobante_pago_url?: string;
  comprobante_cloudinary_id?: string;
  mercadopago_payment_id?: string;
  mercadopago_preference_id?: string;
  notas?: string;
  historial_estados: HistorialEstado[];
  createdAt: string;
  updatedAt: string;
}

export interface PedidoProducto {
  producto_id: string;
  nombre: string;
  imagen: string;
  precio_unitario: number;
  cantidad: number;
  subtotal: number;
}

export interface HistorialEstado {
  estado_anterior: string;
  estado_nuevo: string;
  fecha: string;
  comentario?: string;
}

export interface DatosCliente {
  nombre: string;
  email: string;
  telefono: string;
  direccion: {
    calle: string;
    distrito: string;
    ciudad: string;
    referencia?: string;
  };
}

// ===================================
// API: AUTENTICACIÓN
// ===================================

export const auth = {
  login: async (
    email: string,
    password: string
  ): Promise<ApiResponse<{ token: string; usuario: Usuario; tienda?: Tienda }>> => {
    try {
      const response = await apiClient.post("/auth/login", { email, password });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al iniciar sesión");
      }
      throw new Error("Error de conexión");
    }
  },

  registro: async (datos: {
    nombre: string;
    email: string;
    password: string;
    nombreTienda: string;
    whatsapp: string;
    instagram?: string;
    facebook?: string;
  }): Promise<ApiResponse<{ token: string; usuario: Usuario; tienda: Tienda }>> => {
    try {
      const response = await apiClient.post("/auth/registro", datos);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al registrar");
      }
      throw new Error("Error de conexión");
    }
  },

  me: async (): Promise<ApiResponse<{ usuario: Usuario; tienda?: Tienda }>> => {
    try {
      const response = await apiClient.get("/auth/me");
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al obtener usuario");
      }
      throw new Error("Error de conexión");
    }
  },

  forgotPassword: async (email: string, metodo: "email" | "whatsapp"): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.post("/auth/forgot-password", { email, metodo });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al solicitar código");
      }
      throw new Error("Error de conexión");
    }
  },

  verifyResetCode: async (email: string, code: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.post("/auth/verify-reset-code", { email, code });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Código inválido");
      }
      throw new Error("Error de conexión");
    }
  },

  resetPassword: async (email: string, code: string, nuevaPassword: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.post("/auth/reset-password", { email, code, nuevaPassword });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al cambiar contraseña");
      }
      throw new Error("Error de conexión");
    }
  },
};

// ===================================
// API: PRODUCTOS
// ===================================

export const productos = {
  getMisProductos: async (): Promise<ApiResponse<Producto[]>> => {
    try {
      const response = await apiClient.get("/productos/mis-productos");
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al obtener productos");
      }
      throw new Error("Error de conexión");
    }
  },

  getByTienda: async (slug: string, categoria?: string, buscar?: string): Promise<ApiResponse<Producto[]>> => {
    try {
      const params = new URLSearchParams();
      if (categoria) params.append("categoria", categoria);
      if (buscar) params.append("buscar", buscar);
      const response = await apiClient.get(`/productos/tienda/${slug}?${params.toString()}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al obtener productos");
      }
      throw new Error("Error de conexión");
    }
  },

  getById: async (id: string): Promise<ApiResponse<Producto>> => {
    try {
      const response = await apiClient.get(`/productos/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Producto no encontrado");
      }
      throw new Error("Error de conexión");
    }
  },

  create: async (datos: Partial<Producto>): Promise<ApiResponse<Producto>> => {
    try {
      const response = await apiClient.post("/productos", datos);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al crear producto");
      }
      throw new Error("Error de conexión");
    }
  },

  update: async (id: string, datos: Partial<Producto>): Promise<ApiResponse<Producto>> => {
    try {
      const response = await apiClient.put(`/productos/${id}`, datos);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al actualizar producto");
      }
      throw new Error("Error de conexión");
    }
  },

  delete: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.delete(`/productos/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al eliminar producto");
      }
      throw new Error("Error de conexión");
    }
  },

  updateStock: async (id: string, stock: number, hay_stock: boolean): Promise<ApiResponse<Producto>> => {
    try {
      const response = await apiClient.patch(`/productos/${id}/stock`, { stock, hay_stock });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al actualizar stock");
      }
      throw new Error("Error de conexión");
    }
  },

  clickWhatsApp: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.post(`/productos/${id}/click-whatsapp`);
      return response.data;
    } catch (error) {
      console.warn("Error al registrar click WhatsApp:", error);
      return { success: false, data: { message: "Error" } };
    }
  },
};

// ===================================
// API: TIENDAS
// ===================================

export const tiendas = {
  getBySlug: async (slug: string): Promise<ApiResponse<Tienda>> => {
    try {
      const response = await apiClient.get(`/tiendas/${slug}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Tienda no encontrada");
      }
      throw new Error("Error de conexión");
    }
  },

  getProductos: async (slug: string, categoria?: string, buscar?: string): Promise<ApiResponse<{ tienda: Tienda; productos: Producto[]; total: number }>> => {
    try {
      const params = new URLSearchParams();
      if (categoria) params.append("categoria", categoria);
      if (buscar) params.append("buscar", buscar);
      const queryString = params.toString();
      const url = queryString ? `/tiendas/${slug}/productos?${queryString}` : `/tiendas/${slug}/productos`;
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al obtener productos");
      }
      throw new Error("Error de conexión");
    }
  },

  getMiTienda: async (): Promise<ApiResponse<Tienda>> => {
    try {
      const response = await apiClient.get("/tiendas/mi-tienda");
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al obtener tienda");
      }
      throw new Error("Error de conexión");
    }
  },

  update: async (idOrData: string | Partial<Tienda>, datos?: Partial<Tienda>): Promise<ApiResponse<Tienda>> => {
    try {
      let url: string;
      let payload: Partial<Tienda>;
      if (typeof idOrData === "string") {
        url = `/tiendas/${idOrData}`;
        payload = datos!;
      } else {
        url = "/tiendas/mi-tienda";
        payload = idOrData;
      }
      const response = await apiClient.put(url, payload);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al actualizar tienda");
      }
      throw new Error("Error de conexión");
    }
  },
};

// ===================================
// API: UPLOAD
// ===================================

export const upload = {
  imagen: async (file: File): Promise<ApiResponse<{ url: string; cloudinary_id: string }>> => {
    try {
      const formData = new FormData();
      formData.append("imagen", file);
      const response = await apiClient.post("/upload/imagen", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al subir imagen");
      }
      throw new Error("Error de conexión");
    }
  },

  imagenes: async (files: File[]): Promise<ApiResponse<Array<{ url: string; cloudinary_id: string }>>> => {
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append("imagenes", file));
      const response = await apiClient.post("/upload/imagenes", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al subir imágenes");
      }
      throw new Error("Error de conexión");
    }
  },

  delete: async (cloudinary_id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.delete(`/upload/${cloudinary_id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || "Error al eliminar imagen");
      }
      throw new Error("Error de conexión");
    }
  },
};

// ===================================
// API: PEDIDOS
// ===================================

export const pedidos = {
  crear: async (data: {
    tienda_id: string;
    cliente: DatosCliente;
    productos: Array<{ producto_id: string; cantidad: number }>;
    metodo_pago: 'yape_qr' | 'plin_qr' | 'mercadopago';
    notas?: string;
  }): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.post('/pedidos', data);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al crear pedido');
      }
      throw new Error('Error de conexión');
    }
  },

  getById: async (id: string): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.get(`/pedidos/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Pedido no encontrado');
      }
      throw new Error('Error de conexión');
    }
  },

  subirComprobante: async (pedidoId: string, comprobante_url: string, comprobante_cloudinary_id: string): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.post(`/pedidos/${pedidoId}/subir-comprobante`, { comprobante_url, comprobante_cloudinary_id });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al subir comprobante');
      }
      throw new Error('Error de conexión');
    }
  },

  getMisPedidos: async (params?: {
    estado_pedido?: string;
    estado_pago?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Pedido>> => {
    try {
      const response = await apiClient.get('/pedidos/tienda/mis-pedidos', { params });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener pedidos');
      }
      throw new Error('Error de conexión');
    }
  },

  getEstadisticas: async (): Promise<ApiResponse<{
    total: number;
    nuevos: number;
    confirmados: number;
    pagados: number;
    pendientesPago: number;
    ventas_totales: number;
  }>> => {
    try {
      const response = await apiClient.get('/pedidos/tienda/estadisticas');
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener estadísticas');
      }
      throw new Error('Error de conexión');
    }
  },

  confirmarPago: async (pedidoId: string): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.put(`/pedidos/${pedidoId}/confirmar-pago`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al confirmar pago');
      }
      throw new Error('Error de conexión');
    }
  },

  rechazarPago: async (pedidoId: string, motivo?: string): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.put(`/pedidos/${pedidoId}/rechazar-pago`, { motivo });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al rechazar pago');
      }
      throw new Error('Error de conexión');
    }
  },

  actualizarEstado: async (pedidoId: string, estado: string, comentario?: string): Promise<ApiResponse<Pedido>> => {
    try {
      const response = await apiClient.put(`/pedidos/${pedidoId}/estado`, { estado, comentario });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al actualizar estado');
      }
      throw new Error('Error de conexión');
    }
  },
};

// ===================================
// API: ADMIN
// ===================================

export const admin = {
  getStats: async (): Promise<ApiResponse<{
    usuarios: number;
    vendedores: number;
    admins: number;
    tiendas: number;
    tiendas_activas: number;
    productos: number;
    productos_activos: number;
    productos_sin_stock: number;
  }>> => {
    try {
      const response = await apiClient.get('/admin/stats');
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener estadísticas');
      }
      throw new Error('Error de conexión');
    }
  },

  getUsuarios: async (params?: {
    rol?: string;
    buscar?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Usuario>> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.rol) queryParams.append('rol', params.rol);
      if (params?.buscar) queryParams.append('buscar', params.buscar);
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      const url = queryParams.toString() ? `/admin/usuarios?${queryParams.toString()}` : '/admin/usuarios';
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener usuarios');
      }
      throw new Error('Error de conexión');
    }
  },

  toggleUsuario: async (id: string): Promise<ApiResponse<Usuario>> => {
    try {
      const response = await apiClient.put(`/admin/usuarios/${id}/toggle`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al cambiar estado del usuario');
      }
      throw new Error('Error de conexión');
    }
  },

  deleteUsuario: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.delete(`/admin/usuarios/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al eliminar usuario');
      }
      throw new Error('Error de conexión');
    }
  },

  cambiarRol: async (id: string, rol: 'vendedor' | 'admin'): Promise<ApiResponse<Usuario>> => {
    try {
      const response = await apiClient.put(`/admin/usuarios/${id}/rol`, { rol });
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al cambiar rol');
      }
      throw new Error('Error de conexión');
    }
  },

  getTiendas: async (params?: {
    activa?: string;
    buscar?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Tienda>> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.activa) queryParams.append('activa', params.activa);
      if (params?.buscar) queryParams.append('buscar', params.buscar);
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      const url = queryParams.toString() ? `/admin/tiendas?${queryParams.toString()}` : '/admin/tiendas';
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener tiendas');
      }
      throw new Error('Error de conexión');
    }
  },

  toggleTienda: async (id: string): Promise<ApiResponse<Tienda>> => {
    try {
      const response = await apiClient.put(`/admin/tiendas/${id}/toggle`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al cambiar estado de la tienda');
      }
      throw new Error('Error de conexión');
    }
  },

  deleteTienda: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.delete(`/admin/tiendas/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al eliminar tienda');
      }
      throw new Error('Error de conexión');
    }
  },

  getProductos: async (params?: {
    activo?: string;
    categoria?: string;
    buscar?: string;
    page?: number;
    limit?: number;
  }): Promise<PaginatedResponse<Producto>> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.activo) queryParams.append('activo', params.activo);
      if (params?.categoria) queryParams.append('categoria', params.categoria);
      if (params?.buscar) queryParams.append('buscar', params.buscar);
      if (params?.page) queryParams.append('page', params.page.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      const url = queryParams.toString() ? `/admin/productos?${queryParams.toString()}` : '/admin/productos';
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al obtener productos');
      }
      throw new Error('Error de conexión');
    }
  },

  toggleProducto: async (id: string): Promise<ApiResponse<Producto>> => {
    try {
      const response = await apiClient.put(`/admin/productos/${id}/toggle`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al cambiar estado del producto');
      }
      throw new Error('Error de conexión');
    }
  },

  deleteProducto: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    try {
      const response = await apiClient.delete(`/admin/productos/${id}`);
      return response.data;
    } catch (error) {
      if (error instanceof AxiosError) {
        throw new Error(error.response?.data?.error || 'Error al eliminar producto');
      }
      throw new Error('Error de conexión');
    }
  },
};

// ===================================
// EXPORT DEFAULT
// ===================================

const api = {
  auth,
  productos,
  tiendas,
  upload,
  pedidos,
  admin,
};

export default api;