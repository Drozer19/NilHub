// backend/src/routes/pedidos.js
/**
 * @fileoverview Rutas de Pedidos - API REST
 * 
 * Endpoints para gestión de pedidos:
 * - Crear pedido (público)
 * - Obtener pedido (público/privado)
 * - Listar pedidos de tienda (privado)
 * - Confirmar/rechazar pago (privado)
 * - Actualizar estado (privado)
 * - Subir comprobante (público)
 * 
 * @module PedidosRoutes
 */

const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const pedidosController = require('../controllers/pedidosController');
const { protect } = require('../middleware/auth');

// ===================================
// RUTAS PÚBLICAS
// ===================================

/**
 * @route   POST /api/pedidos
 * @desc    Crear nuevo pedido
 * @access  Public
 */
router.post('/', [
  body('tienda_id').notEmpty().withMessage('ID de tienda es requerido'),
  body('cliente.nombre').trim().notEmpty().withMessage('Nombre del cliente es requerido'),
  body('cliente.email').isEmail().withMessage('Email inválido'),
  body('cliente.telefono').matches(/^[0-9]{8,15}$/).withMessage('Teléfono inválido'),
  body('cliente.direccion.calle').trim().notEmpty().withMessage('Dirección es requerida'),
  body('cliente.direccion.distrito').trim().notEmpty().withMessage('Distrito es requerido'),
  body('cliente.direccion.ciudad').trim().notEmpty().withMessage('Ciudad es requerida'),
  body('productos').isArray({ min: 1 }).withMessage('Debe haber al menos un producto'),
  body('metodo_pago').isIn(['yape_qr', 'plin_qr', 'mercadopago']).withMessage('Método de pago inválido')
], pedidosController.crearPedido);

/**
 * @route   GET /api/pedidos/:id
 * @desc    Obtener un pedido por ID
 * @access  Public (con validación opcional si está autenticado)
 */
router.get('/:id', pedidosController.obtenerPedido);

/**
 * @route   POST /api/pedidos/:id/subir-comprobante
 * @desc    Subir comprobante de pago
 * @access  Public
 */
router.post('/:id/subir-comprobante', [
  body('comprobante_url').notEmpty().withMessage('URL del comprobante es requerida')
], pedidosController.subirComprobante);

// ===================================
// RUTAS PRIVADAS (requieren JWT)
// ===================================

/**
 * @route   GET /api/pedidos/tienda/mis-pedidos
 * @desc    Obtener todos los pedidos de mi tienda
 * @access  Private
 */
router.get('/tienda/mis-pedidos', protect, pedidosController.obtenerMisPedidos);

/**
 * @route   GET /api/pedidos/tienda/estadisticas
 * @desc    Obtener estadísticas de pedidos
 * @access  Private
 */
router.get('/tienda/estadisticas', protect, pedidosController.obtenerEstadisticas);

/**
 * @route   PUT /api/pedidos/:id/confirmar-pago
 * @desc    Confirmar pago de un pedido
 * @access  Private
 */
router.put('/:id/confirmar-pago', protect, pedidosController.confirmarPago);

/**
 * @route   PUT /api/pedidos/:id/rechazar-pago
 * @desc    Rechazar pago de un pedido
 * @access  Private
 */
router.put('/:id/rechazar-pago', protect, [
  body('motivo').optional().trim()
], pedidosController.rechazarPago);

/**
 * @route   PUT /api/pedidos/:id/estado
 * @desc    Actualizar estado del pedido
 * @access  Private
 */
router.put('/:id/estado', protect, [
  body('estado').isIn(['nuevo', 'confirmado', 'preparando', 'enviado', 'entregado', 'cancelado']).withMessage('Estado inválido'),
  body('comentario').optional().trim()
], pedidosController.actualizarEstadoPedido);

module.exports = router;