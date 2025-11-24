// backend/src/routes/admin.js
/**
 * @fileoverview Rutas del panel de administración
 * Gestión de usuarios, tiendas y productos (solo admin)
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { isAdmin } = require('../middleware/isAdmin');

// ===================================
// MIDDLEWARE GLOBAL
// ===================================
// Todas las rutas requieren autenticación y rol admin
router.use(protect);
router.use(isAdmin);

// ===================================
// ESTADÍSTICAS GLOBALES
// ===================================

/**
 * @route   GET /api/admin/stats
 * @desc    Estadísticas generales del sistema
 * @access  Admin
 */
router.get('/stats', async (req, res) => {
  try {
    const Usuario = require('../models/Usuario');
    const Tienda = require('../models/Tienda');
    const Producto = require('../models/Producto');

    const stats = {
      usuarios: await Usuario.countDocuments(),
      vendedores: await Usuario.countDocuments({ rol: 'vendedor' }),
      admins: await Usuario.countDocuments({ rol: 'admin' }),
      tiendas: await Tienda.countDocuments(),
      tiendas_activas: await Tienda.countDocuments({ activa: true }),
      productos: await Producto.countDocuments(),
      productos_activos: await Producto.countDocuments({ activo: true }),
      productos_sin_stock: await Producto.countDocuments({ hay_stock: false })
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Error al obtener estadísticas:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener estadísticas'
    });
  }
});

// ===================================
// GESTIÓN DE USUARIOS
// ===================================

/**
 * @route   GET /api/admin/usuarios
 * @desc    Listar todos los usuarios con paginación y filtros
 * @access  Admin
 */
router.get('/usuarios', async (req, res) => {
  try {
    const Usuario = require('../models/Usuario');
    const Tienda = require('../models/Tienda');
    
    const { rol, buscar, page = 1, limit = 20 } = req.query;
    
    // Construir query de filtros
    const query = {};
    
    if (rol && rol !== 'todos') {
      query.rol = rol;
    }
    
    if (buscar) {
      query.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { email: { $regex: buscar, $options: 'i' } }
      ];
    }
    
    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Obtener usuarios
    const usuarios = await Usuario.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Para cada usuario vendedor, obtener su tienda
    const usuariosConTienda = await Promise.all(
      usuarios.map(async (usuario) => {
        const usuarioObj = usuario.toObject();
        
        if (usuario.rol === 'vendedor') {
          const tienda = await Tienda.findOne({ usuario_id: usuario._id });
          usuarioObj.tienda = tienda;
        }
        
        return usuarioObj;
      })
    );
    
    const total = await Usuario.countDocuments(query);

    res.json({
      success: true,
      count: usuarios.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: usuariosConTienda
    });
  } catch (error) {
    console.error('❌ Error al obtener usuarios:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener usuarios'
    });
  }
});

/**
 * @route   PUT /api/admin/usuarios/:id/toggle
 * @desc    Activar/Desactivar usuario
 * @access  Admin
 */
router.put('/usuarios/:id/toggle', async (req, res) => {
  try {
    const Usuario = require('../models/Usuario');
    
    const usuario = await Usuario.findById(req.params.id);
    
    if (!usuario) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }
    
    // No permitir desactivar al propio admin
    if (usuario._id.toString() === req.usuario._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'No puedes desactivar tu propia cuenta'
      });
    }
    
    usuario.activo = !usuario.activo;
    await usuario.save();
    
    console.log(`✅ Usuario ${usuario.email} ${usuario.activo ? 'activado' : 'desactivado'}`);
    
    res.json({
      success: true,
      data: usuario
    });
  } catch (error) {
    console.error('❌ Error al cambiar estado del usuario:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar estado del usuario'
    });
  }
});

/**
 * @route   DELETE /api/admin/usuarios/:id
 * @desc    Eliminar usuario (y su tienda si es vendedor)
 * @access  Admin
 */
router.delete('/usuarios/:id', async (req, res) => {
  try {
    const Usuario = require('../models/Usuario');
    const Tienda = require('../models/Tienda');
    const Producto = require('../models/Producto');
    
    const usuario = await Usuario.findById(req.params.id);
    
    if (!usuario) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }
    
    // No permitir eliminar al propio admin
    if (usuario._id.toString() === req.usuario._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'No puedes eliminar tu propia cuenta'
      });
    }
    
    // Si es vendedor, eliminar su tienda y productos
    if (usuario.rol === 'vendedor') {
      const tienda = await Tienda.findOne({ usuario_id: usuario._id });
      
      if (tienda) {
        // Eliminar productos de la tienda
        await Producto.deleteMany({ tienda_id: tienda._id });
        
        // Eliminar tienda
        await Tienda.findByIdAndDelete(tienda._id);
        
        console.log(`🗑️ Tienda y productos de ${usuario.email} eliminados`);
      }
    }
    
    // Eliminar usuario
    await Usuario.findByIdAndDelete(req.params.id);
    
    console.log(`✅ Usuario ${usuario.email} eliminado`);
    
    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });
  } catch (error) {
    console.error('❌ Error al eliminar usuario:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar usuario'
    });
  }
});

/**
 * @route   PUT /api/admin/usuarios/:id/rol
 * @desc    Cambiar rol de usuario
 * @access  Admin
 */
router.put('/usuarios/:id/rol', async (req, res) => {
  try {
    const Usuario = require('../models/Usuario');
    const { rol } = req.body;
    
    if (!['vendedor', 'admin'].includes(rol)) {
      return res.status(400).json({
        success: false,
        error: 'Rol inválido. Debe ser "vendedor" o "admin"'
      });
    }
    
    const usuario = await Usuario.findById(req.params.id);
    
    if (!usuario) {
      return res.status(404).json({
        success: false,
        error: 'Usuario no encontrado'
      });
    }
    
    // No permitir cambiar el rol del propio admin
    if (usuario._id.toString() === req.usuario._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'No puedes cambiar tu propio rol'
      });
    }
    
    usuario.rol = rol;
    await usuario.save();
    
    console.log(`✅ Rol de ${usuario.email} cambiado a ${rol}`);
    
    res.json({
      success: true,
      data: usuario
    });
  } catch (error) {
    console.error('❌ Error al cambiar rol:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar rol'
    });
  }
});

// ===================================
// GESTIÓN DE TIENDAS
// ===================================

/**
 * @route   GET /api/admin/tiendas
 * @desc    Listar todas las tiendas con paginación y filtros
 * @access  Admin
 */
router.get('/tiendas', async (req, res) => {
  try {
    const Tienda = require('../models/Tienda');
    const Producto = require('../models/Producto');
    
    const { activa, buscar, page = 1, limit = 20 } = req.query;
    
    // Construir query de filtros
    const query = {};
    
    if (activa && activa !== 'todas') {
      query.activa = activa === 'true';
    }
    
    if (buscar) {
      query.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { slug: { $regex: buscar, $options: 'i' } }
      ];
    }
    
    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Obtener tiendas
    const tiendas = await Tienda.find(query)
      .populate('usuario_id', 'nombre email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Para cada tienda, obtener conteo de productos
    const tiendasConStats = await Promise.all(
      tiendas.map(async (tienda) => {
        const tiendaObj = tienda.toObject();
        
        tiendaObj.productos_count = await Producto.countDocuments({ 
          tienda_id: tienda._id 
        });
        
        tiendaObj.productos_activos_count = await Producto.countDocuments({ 
          tienda_id: tienda._id,
          activo: true
        });
        
        return tiendaObj;
      })
    );
    
    const total = await Tienda.countDocuments(query);

    res.json({
      success: true,
      count: tiendas.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: tiendasConStats
    });
  } catch (error) {
    console.error('❌ Error al obtener tiendas:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener tiendas'
    });
  }
});

/**
 * @route   PUT /api/admin/tiendas/:id/toggle
 * @desc    Activar/Desactivar tienda
 * @access  Admin
 */
router.put('/tiendas/:id/toggle', async (req, res) => {
  try {
    const Tienda = require('../models/Tienda');
    
    const tienda = await Tienda.findById(req.params.id);
    
    if (!tienda) {
      return res.status(404).json({
        success: false,
        error: 'Tienda no encontrada'
      });
    }
    
    tienda.activa = !tienda.activa;
    await tienda.save();
    
    console.log(`✅ Tienda ${tienda.nombre} ${tienda.activa ? 'activada' : 'desactivada'}`);
    
    res.json({
      success: true,
      data: tienda
    });
  } catch (error) {
    console.error('❌ Error al cambiar estado de tienda:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar estado de tienda'
    });
  }
});

/**
 * @route   DELETE /api/admin/tiendas/:id
 * @desc    Eliminar tienda y todos sus productos
 * @access  Admin
 */
router.delete('/tiendas/:id', async (req, res) => {
  try {
    const Tienda = require('../models/Tienda');
    const Producto = require('../models/Producto');
    
    const tienda = await Tienda.findById(req.params.id);
    
    if (!tienda) {
      return res.status(404).json({
        success: false,
        error: 'Tienda no encontrada'
      });
    }
    
    // Eliminar todos los productos de la tienda
    await Producto.deleteMany({ tienda_id: tienda._id });
    
    // Eliminar tienda
    await Tienda.findByIdAndDelete(req.params.id);
    
    console.log(`✅ Tienda ${tienda.nombre} y sus productos eliminados`);
    
    res.json({
      success: true,
      message: 'Tienda eliminada exitosamente'
    });
  } catch (error) {
    console.error('❌ Error al eliminar tienda:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar tienda'
    });
  }
});

// ===================================
// GESTIÓN GLOBAL DE PRODUCTOS
// ===================================

/**
 * @route   GET /api/admin/productos
 * @desc    Listar todos los productos de todas las tiendas
 * @access  Admin
 */
router.get('/productos', async (req, res) => {
  try {
    const Producto = require('../models/Producto');
    const Tienda = require('../models/Tienda');
    
    const { activo, categoria, buscar, page = 1, limit = 20 } = req.query;
    
    // Construir query de filtros
    const query = {};
    
    if (activo && activo !== 'todos') {
      query.activo = activo === 'true';
    }
    
    if (categoria && categoria !== 'todas') {
      query.categoria = categoria;
    }
    
    if (buscar) {
      query.$or = [
        { nombre: { $regex: buscar, $options: 'i' } },
        { marca: { $regex: buscar, $options: 'i' } },
        { descripcion: { $regex: buscar, $options: 'i' } }
      ];
    }
    
    // Paginación
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Obtener productos
    const productos = await Producto.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    // Para cada producto, obtener info de la tienda
    const productosConTienda = await Promise.all(
      productos.map(async (producto) => {
        const productoObj = producto.toObject();
        
        const tienda = await Tienda.findById(producto.tienda_id)
          .select('nombre slug')
          .populate('usuario_id', 'nombre email');
        
        productoObj.tienda = tienda;
        
        return productoObj;
      })
    );
    
    const total = await Producto.countDocuments(query);

    res.json({
      success: true,
      count: productos.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      data: productosConTienda
    });
  } catch (error) {
    console.error('❌ Error al obtener productos:', error);
    res.status(500).json({
      success: false,
      error: 'Error al obtener productos'
    });
  }
});

/**
 * @route   DELETE /api/admin/productos/:id
 * @desc    Eliminar producto (de cualquier tienda)
 * @access  Admin
 */
router.delete('/productos/:id', async (req, res) => {
  try {
    const Producto = require('../models/Producto');
    
    const producto = await Producto.findById(req.params.id);
    
    if (!producto) {
      return res.status(404).json({
        success: false,
        error: 'Producto no encontrado'
      });
    }
    
    await Producto.findByIdAndDelete(req.params.id);
    
    console.log(`✅ Producto ${producto.nombre} eliminado por admin`);
    
    res.json({
      success: true,
      message: 'Producto eliminado exitosamente'
    });
  } catch (error) {
    console.error('❌ Error al eliminar producto:', error);
    res.status(500).json({
      success: false,
      error: 'Error al eliminar producto'
    });
  }
});

/**
 * @route   PUT /api/admin/productos/:id/toggle
 * @desc    Activar/Desactivar producto
 * @access  Admin
 */
router.put('/productos/:id/toggle', async (req, res) => {
  try {
    const Producto = require('../models/Producto');
    
    const producto = await Producto.findById(req.params.id);
    
    if (!producto) {
      return res.status(404).json({
        success: false,
        error: 'Producto no encontrado'
      });
    }
    
    producto.activo = !producto.activo;
    await producto.save();
    
    console.log(`✅ Producto ${producto.nombre} ${producto.activo ? 'activado' : 'desactivado'}`);
    
    res.json({
      success: true,
      data: producto
    });
  } catch (error) {
    console.error('❌ Error al cambiar estado de producto:', error);
    res.status(500).json({
      success: false,
      error: 'Error al cambiar estado de producto'
    });
  }
});

module.exports = router;