import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import { obtenerGastosMes } from '../services/gastos.service';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const anioRaw = req.query.anio as string | undefined;
    const mesRaw = req.query.mes as string | undefined;

    let anio: number | undefined;
    let mes: number | undefined;

    if (anioRaw !== undefined && anioRaw !== '') {
      anio = Number(anioRaw);
      if (!Number.isInteger(anio)) {
        throw new AppError(400, 'El parámetro anio debe ser un número entero.');
      }
    }

    if (mesRaw !== undefined && mesRaw !== '') {
      mes = Number(mesRaw);
      if (!Number.isInteger(mes)) {
        throw new AppError(400, 'El parámetro mes debe ser un número entero.');
      }
    }

    const resultado = await obtenerGastosMes(anio, mes);
    res.json(resultado);
  }),
);

export default router;
