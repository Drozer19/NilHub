// backend/src/models/Pedido.js
const mongoose = require('mongoose');

/**
 * @description Esquema de Pedido para NilHub
 * Maneja pedidos de clientes con múltiples métodos de pago
 * 
 * @typedef {Object} Pedido
 * @property {ObjectId} tienda_id - ID de la tienda
 * @property {Object} cliente - Datos del cliente
 * @property {Array} productos - Array de productos del pedido
 * @property {number} subtotal - Suma de productos
 * @property {number} descuento - Descuento aplicado
 * @property {number} total - Total a pagar
 * @property {string} metodo_pago - Método de pago seleccionado
 * @property {string} estado_pago - Estado del pago
 * @property {string} estado_pedido - Estado del pedido
 * @property {string} comprobante_pago_url - Screenshot del pago
 * @property {string} mercadopago_payment_id - ID de pago de MP
 * @property {string} notas - Notas adicionales del cliente
 * @property {Date} createdAt - Fecha de creación
 * @property {Date} updatedAt - Fecha de última actualización
 */
const pedidoSchema = new mongoose.Schema({
  // ===================================
  // RELACIONES
  // ===================================
  
  tienda_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tienda',
    required: true,
    index: true
  },

  // ===================================
  // DATOS DEL CLIENTE
  // ===================================
  
  cliente: {
    nombre: {
      type: String,
      required: [true, 'El nombre del cliente es obligatorio'],
      trim: true,
      minlength: [2, 'El nombre debe tener al menos 2 caracteres'],
      maxlength: [100, 'El nombre no puede exceder 100 caracteres']
    },
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Email inválido']
    },
    telefono: {
      type: String,
      required: [true, 'El teléfono es obligatorio'],
      trim: true,
      match: [/^[0-9]{8,15}$/, 'Teléfono inválido (8-15 dígitos)']
    },
    direccion: {
      calle: {
        type: String,
        required: [true, 'La dirección es obligatoria'],
        trim: true,
        maxlength: [200, 'Dirección muy larga']
      },
      distrito: {
        type: String,
        required: [true, 'El distrito es obligatorio'],
        trim: true
      },
      ciudad: {
        type: String,
        required: [true, 'La ciudad es obligatoria'],
        trim: true
      },
      referencia: {
        type: String,
        trim: true,
        maxlength: [200, 'Referencia muy larga']
      }
    }
  },

  // ===================================
  // PRODUCTOS
  // ===================================
  
  productos: [{
    producto_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Producto',
      required: true
    },
    nombre: {
      type: String,
      required: true
    },
    imagen: {
      type: String,
      required: true
    },
    precio_unitario: {
      type: Number,
      required: true,
      min: [0, 'El precio no puede ser negativo']
    },
    cantidad: {
      type: Number,
      required: true,
      min: [1, 'La cantidad debe ser al menos 1']
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'El subtotal no puede ser negativo']
    }
  }],

  // ===================================
  // MONTOS
  // ===================================
  
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'El subtotal no puede ser negativo']
  },
  
  descuento: {
    type: Number,
    default: 0,
    min: [0, 'El descuento no puede ser negativo']
  },
  
  total: {
    type: Number,
    required: true,
    min: [0, 'El total no puede ser negativo']
  },

  // ===================================
  // MÉTODO DE PAGO
  // ===================================
  
  metodo_pago: {
    type: String,
    enum: {
      values: ['yape_qr', 'plin_qr', 'mercadopago'],
      message: 'Método de pago inválido'
    },
    required: [true, 'El método de pago es obligatorio'],
    index: true
  },

  // ===================================
  // ESTADOS
  // ===================================
  
  estado_pago: {
    type: String,
    enum: {
      values: ['pendiente', 'verificando', 'pagado', 'rechazado'],
      message: 'Estado de pago inválido'
    },
    default: 'pendiente',
    index: true
  },

  estado_pedido: {
    type: String,
    enum: {
      values: ['nuevo', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado'],
      message: 'Estado de pedido inválido'
    },
    default: 'nuevo',
    index: true
  },

  // ===================================
  // DATOS DE PAGO
  // ===================================
  
  // Para pagos con QR (Yape/Plin)
  comprobante_pago_url: {
    type: String,
    trim: true
  },
  comprobante_cloudinary_id: {
    type: String,
    trim: true
  },

  // Para pagos con Mercado Pago
  mercadopago_payment_id: {
    type: String,
    trim: true
  },
  mercadopago_preference_id: {
    type: String,
    trim: true
  },

  // ===================================
  // DATOS ADICIONALES
  // ===================================
  
  notas: {
    type: String,
    trim: true,
    maxlength: [500, 'Las notas no pueden exceder 500 caracteres']
  },

  // Historial de cambios de estado
  historial_estados: [{
    estado_anterior: String,
    estado_nuevo: String,
    fecha: {
      type: Date,
      default: Date.now
    },
    comentario: String
  }]

}, {
  timestamps: true
});

// ===================================
// ÍNDICES
// ===================================

pedidoSchema.index({ tienda_id: 1, estado_pedido: 1 });
pedidoSchema.index({ tienda_id: 1, estado_pago: 1 });
pedidoSchema.index({ 'cliente.email': 1 });
pedidoSchema.index({ createdAt: -1 });

// ===================================
// MÉTODOS DE INSTANCIA
// ===================================

/**
 * @description Calcula el total del pedido
 * @returns {number} Total calculado
 */
pedidoSchema.methods.calcularTotal = function() {
  const subtotal = this.productos.reduce((sum, item) => sum + item.subtotal, 0);
  this.subtotal = subtotal;
  this.total = subtotal - (this.descuento || 0);
  return this.total;
};

/**
 * @description Cambia el estado del pedido y registra en historial
 * @param {string} nuevoEstado - Nuevo estado del pedido
 * @param {string} comentario - Comentario opcional
 * @returns {Promise<Pedido>} Pedido actualizado
 */
pedidoSchema.methods.cambiarEstadoPedido = async function(nuevoEstado, comentario = '') {
  const estadoAnterior = this.estado_pedido;
  
  this.estado_pedido = nuevoEstado;
  
  // Registrar en historial
  this.historial_estados.push({
    estado_anterior: estadoAnterior,
    estado_nuevo: nuevoEstado,
    fecha: new Date(),
    comentario
  });
  
  return await this.save();
};

/**
 * @description Cambia el estado del pago y registra en historial
 * @param {string} nuevoEstado - Nuevo estado del pago
 * @param {string} comentario - Comentario opcional
 * @returns {Promise<Pedido>} Pedido actualizado
 */
pedidoSchema.methods.cambiarEstadoPago = async function(nuevoEstado, comentario = '') {
  const estadoAnterior = this.estado_pago;
  
  this.estado_pago = nuevoEstado;
  
  // Registrar en historial
  this.historial_estados.push({
    estado_anterior: `pago:${estadoAnterior}`,
    estado_nuevo: `pago:${nuevoEstado}`,
    fecha: new Date(),
    comentario
  });
  
  // Si el pago es confirmado, cambiar estado del pedido automáticamente
  if (nuevoEstado === 'pagado' && this.estado_pedido === 'nuevo') {
    this.estado_pedido = 'confirmado';
  }
  
  return await this.save();
};

/**
 * @description Verifica si el pedido puede ser cancelado
 * @returns {boolean} True si puede cancelarse
 */
pedidoSchema.methods.puedeCancelar = function() {
  return ['nuevo', 'confirmado'].includes(this.estado_pedido) && 
         this.estado_pago !== 'pagado';
};

// ===================================
// MÉTODOS ESTÁTICOS
// ===================================

/**
 * @description Obtiene pedidos de una tienda con filtros
 * @static
 * @param {string} tiendaId - ID de la tienda
 * @param {Object} filtros - Filtros opcionales
 * @returns {Promise<Array<Pedido>>} Lista de pedidos
 */
pedidoSchema.statics.porTienda = function(tiendaId, filtros = {}) {
  const query = { tienda_id: tiendaId };
  
  if (filtros.estado_pedido) {
    query.estado_pedido = filtros.estado_pedido;
  }
  
  if (filtros.estado_pago) {
    query.estado_pago = filtros.estado_pago;
  }
  
  return this.find(query)
    .populate('productos.producto_id', 'nombre imagenes')
    .sort({ createdAt: -1 });
};

/**
 * @description Obtiene estadísticas de pedidos de una tienda
 * @static
 * @param {string} tiendaId - ID de la tienda
 * @returns {Promise<Object>} Estadísticas
 */
pedidoSchema.statics.estadisticas = async function(tiendaId) {
  const [total, nuevos, confirmados, pagados, pendientesPago] = await Promise.all([
    this.countDocuments({ tienda_id: tiendaId }),
    this.countDocuments({ tienda_id: tiendaId, estado_pedido: 'nuevo' }),
    this.countDocuments({ tienda_id: tiendaId, estado_pedido: 'confirmado' }),
    this.countDocuments({ tienda_id: tiendaId, estado_pago: 'pagado' }),
    this.countDocuments({ tienda_id: tiendaId, estado_pago: 'pendiente' })
  ]);
  
  return {
    total,
    nuevos,
    confirmados,
    pagados,
    pendientesPago
  };
};

// ===================================
// MIDDLEWARE
// ===================================

/**
 * @description Calcula totales antes de guardar
 * @middleware
 */
pedidoSchema.pre('save', function(next) {
  // Recalcular subtotales de productos
  this.productos.forEach(item => {
    item.subtotal = item.precio_unitario * item.cantidad;
  });
  
  // Calcular total del pedido
  this.calcularTotal();
  
  next();
});

module.exports = mongoose.model('Pedido', pedidoSchema);