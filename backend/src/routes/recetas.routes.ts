import { DificultadReceta, EpocaReceta } from '@prisma/client';
import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  actualizarReceta,
  cocinarReceta,
  crearReceta,
  eliminarReceta,
  listarRecetas,
  obtenerRecetaPorId,
  obtenerSugerenciasRecetas,
} from '../services/recetas.service';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

// Debe ir antes de /:id para evitar colisión de rutas
router.get(
  '/sugerencias',
  asyncHandler(async (req, res) => {
    const personasRaw = req.query.personas as string | undefined;
    let personas: number | undefined;

    if (personasRaw !== undefined && personasRaw !== '') {
      personas = Number(personasRaw);
      if (!Number.isInteger(personas) || personas < 1) {
        throw new AppError(
          400,
          'El parámetro personas debe ser un número entero mayor o igual a 1.',
        );
      }
    }

    const resultado = await obtenerSugerenciasRecetas(personas);
    res.json(resultado);
  }),
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const dificultadRaw = req.query.dificultad as string | undefined;
    const epocaRaw = req.query.epoca as string | undefined;

    if (
      dificultadRaw &&
      !Object.values(DificultadReceta).includes(
        dificultadRaw as DificultadReceta,
      )
    ) {
      throw new AppError(400, 'Dificultad inválida.');
    }
    if (
      epocaRaw &&
      !Object.values(EpocaReceta).includes(epocaRaw as EpocaReceta)
    ) {
      throw new AppError(400, 'Época inválida.');
    }

    const recetas = await listarRecetas({
      dificultad: dificultadRaw as DificultadReceta | undefined,
      epoca: epocaRaw as EpocaReceta | undefined,
    });
    res.json(recetas);
  }),
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const receta = await obtenerRecetaPorId(String(req.params.id));
    res.json(receta);
  }),
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const receta = await crearReceta(req.body);
    res.status(201).json(receta);
  }),
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const receta = await actualizarReceta(String(req.params.id), req.body);
    res.json(receta);
  }),
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await eliminarReceta(String(req.params.id));
    res.status(204).send();
  }),
);

router.post(
  '/:id/cocinar',
  asyncHandler(async (req, res) => {
    const personasRaw = req.body?.personas;
    const personas =
      personasRaw !== undefined ? Number(personasRaw) : undefined;
    const reportadoPorId = req.body?.reportadoPorId
      ? String(req.body.reportadoPorId)
      : null;
    const resultado = await cocinarReceta(
      String(req.params.id),
      personas,
      reportadoPorId,
    );
    res.json(resultado);
  }),
);

export default router;
