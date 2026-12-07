import { CategoriaProducto } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  actualizarProducto,
  ajustarProducto,
  crearProducto,
  eliminarProducto,
  listarProductos,
  obtenerProductoPorId,
} from '../services/inventario.service';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const categoriaRaw = req.query.categoria as string | undefined;
    let categoria: CategoriaProducto | undefined;

    if (categoriaRaw) {
      if (
        !Object.values(CategoriaProducto).includes(
          categoriaRaw as CategoriaProducto,
        )
      ) {
        throw new AppError(
          400,
          'Categoría inválida. Use ALIMENTOS, ASEO_LIMPIEZA o MASCOTAS.',
        );
      }
      categoria = categoriaRaw as CategoriaProducto;
    }

    const productos = await listarProductos(categoria);
    res.json(productos);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const producto = await obtenerProductoPorId(String(req.params.id));
    res.json(producto);
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const resultado = await crearProducto(req.body);
    res.status(201).json(resultado);
  }),
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const resultado = await actualizarProducto(String(req.params.id), req.body);
    res.json(resultado);
  }),
);

router.patch(
  '/:id/ajustar',
  asyncHandler(async (req, res) => {
    const resultado = await ajustarProducto(String(req.params.id), req.body);
    res.json(resultado);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await eliminarProducto(String(req.params.id));
    res.status(204).send();
  }),
);

export default router;
