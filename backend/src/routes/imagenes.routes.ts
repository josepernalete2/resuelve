import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import { asyncHandler } from '../utils/errors';
import { subirImagenOptimizada } from '../utils/imagenes';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.post(
  '/subir',
  asyncHandler(async (req, res) => {
    const resultado = await subirImagenOptimizada({
      base64: String(req.body?.base64 ?? ''),
      mimeType: String(req.body?.mimeType ?? ''),
      carpeta: req.body?.carpeta === 'productos' ? 'productos' : 'recetas',
    });
    res.status(201).json(resultado);
  }),
);

export default router;
