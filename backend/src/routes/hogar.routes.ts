import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  actualizarHogar,
  obtenerHogarActual,
} from '../services/hogar.service';
import { asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const hogar = await obtenerHogarActual();
    res.json(hogar);
  }),
);

router.put(
  '/',
  asyncHandler(async (req, res) => {
    const hogar = await actualizarHogar(req.body);
    res.json(hogar);
  }),
);

export default router;
