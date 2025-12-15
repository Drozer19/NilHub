// backend/src/controllers/pedidosController.js
const Pedido = require('../models/Pedido');
const Tienda = require('../models/Tienda');
const Producto = require('../models/Producto');
const { enviarEmailPedido, enviarEmailConfirmacionPago } = require('../services/emailService');

/**
 * @route   POST /api/pedidos
 * @desc    Crear nuevo pedido
 * @access  Public
 */
const crearPedido = async (req, res) => {
  try {
    const {
      tienda_id,
      cliente,
      productos,
      metodo_pago,
      notas
    } = req.body;

    // ===================================
    // VALIDACIONES
    // ===================================

    // 1. Validar que la tienda existe y está activa
    const tienda = await Tienda.findById(tienda_id);
    if (!tienda || !tienda.activa) {
      return res.status(404).json({
        success: false,
        error: 'Tienda no encontrada o inactiva'
      });
    }

    // 2. Validar que hay productos
    if (!productos || productos.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'El pedido debe tener al menos un producto'
      });
    }

    // 3. Validar y procesar productos
    const productosValidados = [];
    let subtotalCalculado = 0;

    for (const item of productos) {
      // Buscar producto en BD
      const producto = await Producto.findById(item.producto_id);
      
      if (!producto || !producto.activo) {
        return res.status(400).json({
          success: false,
          error: `Producto ${item.producto_id} no disponible`
        });
      }

      // Verificar stock
      if (producto.stock < item.cantidad) {
        return res.status(400).json({
          success: false,
          error: `Stock insuficiente para ${producto.nombre}. Disponible: ${producto.stock}`
        });
      }

      // Calcular precio (usar precio de oferta si existe)
      const precioUnitario = producto.precio_oferta || producto.precio;
      const subtotal = precioUnitario * item.cantidad;
      subtotalCalculado += subtotal;

      productosValidados.push({
        producto_id: producto._id,
        nombre: producto.nombre,
        imagen: producto.imagenes[0]?.url || '',
        precio_unitario: precioUnitario,
        cantidad: item.cantidad,
        subtotal: subtotal
      });
    }

    // ===================================
    // CREAR PEDIDO
    // ===================================

    const pedido = await Pedido.create({
      tienda_id,
      cliente,
      productos: productosValidados,
      subtotal: subtotalCalculado,
      descuento: 0,
      total: subtotalCalculado,
      metodo_pago,
      estado_pago: 'pendiente',
      estado_pedido: 'nuevo',
      notas: notas || ''
    });

    console.log(`✅ Pedido creado: ${pedido._id} | Cliente: ${cliente.nombre} | Total: S/ ${pedido.total}`);

    // ===================================
    // ENVIAR EMAIL AL CLIENTE
    // ===================================

    try {
      await enviarEmailPedido(pedido, tienda);
      console.log(`📧 Email de pedido enviado a: ${cliente.email}`);
    } catch (emailError) {
      console.error('⚠️ Error al enviar email (no crítico):', emailError.message);
      // No fallar el pedido si el email falla
    }

    // ===================================
    // RESPUESTA
    // ===================================

    res.status(201).json({
      success: true,
      data: pedido,
      message: 'Pedido creado exitosamente'
    });

  } catch (error) {
    console.error('❌ Error al crear pedido:', error);
    
    if (error.name === 'ValidationError') {
      const errores = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        error: errores[0] || 'Error de validación'
      });
    }

    res.status(500).json({
      success: false,
      error: 'Error al crear pedido'
    });
  }
};

/**
 * @route   GET /api/pedidos/:id
 * @desc    Obtener un pedido por ID
 * @access  Public (con token del pedido) / Private (vendedor)
 */
const obtenerPedido = async (req, res) => {
  try {
    const { id } = req.params;

    const pedido = await Pedido.findById(id)
      .populate('tienda_id', 'nombre slug whatsapp')
      .populate('productos.producto_id', 'nombre imagenes categoria');

    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: 'Pedido no encontrado'
      });
    }

    // Si hay usuario autenticado, verificar que sea de su tienda
    if (req.usuario) {
      const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });
      
      if (tienda && pedido.tienda_id._id.toString() !== tienda._id.toString()) {
        return res.status(403).json({
          success: false,
          error: 'No autorizado para ver este pedido'
        });
      }
    }

    res.json({
      success: true,
      data: pedido
    });

  } catch (error) {
    console.error('❌ Error al obtener pedido:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener pedido'
    });
  }
};

/**
 * @route   GET /api/pedidos/tienda/mis-pedidos
 * @desc    Obtener todos los pedidos de mi tienda
 * @access  Private (requiere JWT de vendedor)
 */
const obtenerMisPedidos = async (req, res) => {
  try {
    // Obtener tienda del usuario
    const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });

    if (!tienda) {
      return res.status(404).json({
        success: false,
        error: 'Tienda no encontrada'
      });
    }

    // Filtros opcionales
    const { estado_pedido, estado_pago, page = 1, limit = 20 } = req.query;

    const query = { tienda_id: tienda._id };
    if (estado_pedido) query.estado_pedido = estado_pedido;
    if (estado_pago) query.estado_pago = estado_pago;

    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [pedidos, total] = await Promise.all([
      Pedido.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('productos.producto_id', 'nombre imagenes'),
      Pedido.countDocuments(query)
    ]);

    res.json({
      success: true,
      count: pedidos.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: pedidos
    });

  } catch (error) {
    console.error('❌ Error al obtener pedidos:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener pedidos'
    });
  }
};

/**
 * @route   PUT /api/pedidos/:id/confirmar-pago
 * @desc    Confirmar pago de un pedido (vendedor)
 * @access  Private (requiere JWT de vendedor)
 */
const confirmarPago = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscar pedido
    const pedido = await Pedido.findById(id).populate('tienda_id');

    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: 'Pedido no encontrado'
      });
    }

    // Verificar que sea de la tienda del usuario
    const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });

    if (!tienda || pedido.tienda_id._id.toString() !== tienda._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'No autorizado para confirmar este pedido'
      });
    }

    // Cambiar estado del pago
    await pedido.cambiarEstadoPago('pagado', 'Confirmado por vendedor');

    console.log(`✅ Pago confirmado: Pedido ${pedido._id}`);

    // Enviar email de confirmación al cliente
    try {
      await enviarEmailConfirmacionPago(pedido);
      console.log(`📧 Email de confirmación enviado a: ${pedido.cliente.email}`);
    } catch (emailError) {
      console.error('⚠️ Error al enviar email (no crítico):', emailError.message);
    }

    res.json({
      success: true,
      data: pedido,
      message: 'Pago confirmado exitosamente'
    });

  } catch (error) {
    console.error('❌ Error al confirmar pago:', error);
    res.status(500).json({
      success: false,
      error: 'Error al confirmar pago'
    });
  }
};

/**
 * @route   PUT /api/pedidos/:id/rechazar-pago
 * @desc    Rechazar pago de un pedido (vendedor)
 * @access  Private (requiere JWT de vendedor)
 */
const rechazarPago = async (req, res) => {
  try {
    const { id } = req.params;
    const { motivo } = req.body;

    const pedido = await Pedido.findById(id).populate('tienda_id');

    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: 'Pedido no encontrado'
      });
    }

    // Verificar autorización
    const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });

    if (!tienda || pedido.tienda_id._id.toString() !== tienda._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'No autorizado'
      });
    }

    // Cambiar estado
    await pedido.cambiarEstadoPago('rechazado', motivo || 'Pago no válido');

    console.log(`⚠️ Pago rechazado: Pedido ${pedido._id} | Motivo: ${motivo}`);

    res.json({
      success: true,
      data: pedido,
      message: 'Pago rechazado'
    });

  } catch (error) {
    console.error('❌ Error al rechazar pago:', error);
    res.status(500).json({
      success: false,
      error: 'Error al rechazar pago'
    });
  }
};

/**
 * @route   PUT /api/pedidos/:id/estado
 * @desc    Actualizar estado del pedido (vendedor)
 * @access  Private (requiere JWT de vendedor)
 */
const actualizarEstadoPedido = async (req, res) => {
  try {
    const { id } = req.params;
    const { estado, comentario } = req.body;

    // Validar estado
    const estadosValidos = ['nuevo', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado'];
    if (!estadosValidos.includes(estado)) {
      return res.status(400).json({
        success: false,
        error: 'Estado inválido'
      });
    }

    const pedido = await Pedido.findById(id).populate('tienda_id');

    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: 'Pedido no encontrado'
      });
    }

    // Verificar autorización
    const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });

    if (!tienda || pedido.tienda_id._id.toString() !== tienda._id.toString()) {
      return res.status(403).json({
        success: false,
        error: 'No autorizado'
      });
    }

    // Actualizar estado
    await pedido.cambiarEstadoPedido(estado, comentario || '');

    console.log(`✅ Estado actualizado: Pedido ${pedido._id} → ${estado}`);

    res.json({
      success: true,
      data: pedido,
      message: 'Estado actualizado'
    });

  } catch (error) {
    console.error('❌ Error al actualizar estado:', error);
    res.status(500).json({
      success: false,
      error: 'Error al actualizar estado'
    });
  }
};

/**
 * @route   POST /api/pedidos/:id/subir-comprobante
 * @desc    Subir comprobante de pago (cliente)
 * @access  Public
 */
const subirComprobante = async (req, res) => {
  try {
    const { id } = req.params;
    const { comprobante_url, comprobante_cloudinary_id } = req.body;

    if (!comprobante_url) {
      return res.status(400).json({
        success: false,
        error: 'URL del comprobante es requerida'
      });
    }

    const pedido = await Pedido.findById(id);

    if (!pedido) {
      return res.status(404).json({
        success: false,
        error: 'Pedido no encontrado'
      });
    }

    // Actualizar comprobante
    pedido.comprobante_pago_url = comprobante_url;
    pedido.comprobante_cloudinary_id = comprobante_cloudinary_id;
    
    // Cambiar estado a "verificando"
    await pedido.cambiarEstadoPago('verificando', 'Comprobante subido por cliente');

    console.log(`📸 Comprobante subido: Pedido ${pedido._id}`);

    res.json({
      success: true,
      data: pedido,
      message: 'Comprobante subido. Esperando verificación del vendedor.'
    });

  } catch (error) {
    console.error('❌ Error al subir comprobante:', error);
    res.status(500).json({
      success: false,
      error: 'Error al subir comprobante'
    });
  }
};

/**
 * @route   GET /api/pedidos/tienda/estadisticas
 * @desc    Obtener estadísticas de pedidos de mi tienda
 * @access  Private (requiere JWT de vendedor)
 */
const obtenerEstadisticas = async (req, res) => {
  try {
    const tienda = await Tienda.findOne({ usuario_id: req.usuario._id });

    if (!tienda) {
      return res.status(404).json({
        success: false,
        error: 'Tienda no encontrada'
      });
    }

    const stats = await Pedido.estadisticas(tienda._id);

    // Calcular ventas totales
    const pedidosPagados = await Pedido.find({
      tienda_id: tienda._id,
      estado_pago: 'pagado'
    });

    const ventasTotales = pedidosPagados.reduce((sum, pedido) => sum + pedido.total, 0);

    res.json({
      success: true,
      data: {
        ...stats,
        ventas_totales: ventasTotales
      }
    });

  } catch (error) {
    console.error('❌ Error al obtener estadísticas:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas'
    });
  }
};

module.exports = {
  crearPedido,
  obtenerPedido,
  obtenerMisPedidos,
  confirmarPago,
  rechazarPago,
  actualizarEstadoPedido,
  subirComprobante,
  obtenerEstadisticas
};