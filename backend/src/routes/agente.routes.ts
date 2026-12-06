import { Router } from 'express';
import {
  obtenerDiagnosticoAgente,
  responderConsultaAgente,
} from '../services/agente.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

router.get(
  '/diagnostico',
  asyncHandler(async (req, res) => {
    const personasRaw = req.query.personas as string | undefined;
    const personas =
      personasRaw !== undefined && personasRaw !== ''
        ? Number(personasRaw)
        : undefined;
    const diag = await obtenerDiagnosticoAgente(personas);
    res.json(diag);
  }),
);

router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const respuesta = await responderConsultaAgente({
      mensaje: String(req.body?.mensaje ?? ''),
      personas:
        req.body?.personas !== undefined
          ? Number(req.body.personas)
          : undefined,
      miembroId: req.body?.miembroId ? String(req.body.miembroId) : undefined,
    });
    res.json(respuesta);
  }),
);

export default router;
