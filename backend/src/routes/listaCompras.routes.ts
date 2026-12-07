import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  actualizarItemLista,
  agregarFaltantesDeReceta,
  agregarItemLista,
  eliminarItemLista,
  finalizarCompra,
  obtenerListaCompras,
} from '../services/listaCompras.service';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const lista = await obtenerListaCompras();
    res.json(lista);
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    if (req.body?.recetaId) {
      const personas =
        req.body.personas !== undefined ? Number(req.body.personas) : undefined;
      const reportadoPorId = req.body.reportadoPorId
        ? String(req.body.reportadoPorId)
        : null;
      const resultado = await agregarFaltantesDeReceta(
        String(req.body.recetaId),
        personas,
        reportadoPorId,
      );
      res.status(201).json(resultado);
      return;
    }

    const item = await agregarItemLista(req.body);
    res.status(201).json(item);
  }),
);

router.post(
  '/finalizar',
  asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body) ? req.body : req.body?.items;
    const pagadoPorId = req.body?.pagadoPorId
      ? String(req.body.pagadoPorId)
      : null;
    if (!Array.isArray(items)) {
      throw new AppError(
        400,
        'Debe enviar un arreglo de ítems comprados en el campo "items".',
      );
    }

    const resultado = await finalizarCompra(items, pagadoPorId);
    res.status(201).json(resultado);
  }),
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const item = await actualizarItemLista(String(req.params.id), req.body);
    res.json(item);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await eliminarItemLista(String(req.params.id));
    res.status(204).send();
  }),
);

export default router;
