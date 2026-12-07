import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  MAX_MENSAJE_AGENTE_LENGTH,
  confirmarActualizacionDespensa,
  obtenerDiagnosticoAgente,
  responderConsultaAgente,
} from '../services/agente.service';
import { AppError, asyncHandler } from '../utils/errors';

const router = Router();

// Autenticación y aislamiento de hogar obligatorios en todo el módulo del Agente
router.use(requireAuth, requireHogarAccess);

// Rate limiter por usuario + hogar para proteger cuota/tokens del Agente
const windowMs = Number(process.env.AGENTE_RATE_LIMIT_WINDOW_MS ?? 60_000);
const maxRequests = Number(process.env.AGENTE_RATE_LIMIT_MAX ?? 20);

const agenteRateLimiter = rateLimit({
  windowMs: Number.isFinite(windowMs) && windowMs > 0 ? windowMs : 60_000,
  limit: Number.isFinite(maxRequests) && maxRequests > 0 ? maxRequests : 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => {
    const userKey = req.authUser?.isGuest
      ? ipKeyGenerator(req.ip ?? '127.0.0.1')
      : (req.authUser?.id ?? ipKeyGenerator(req.ip ?? '127.0.0.1'));
    return `agente:${req.hogarId ?? 'global'}:${userKey}`;
  },
  handler: (_req, res) => {
    res.status(429).json({
      error:
        'Has enviado muchas consultas seguidas al ayudante. Espera un momento antes de volver a preguntar.',
    });
  },
});

router.use(agenteRateLimiter);

router.get(
  '/diagnostico',
  asyncHandler(async (req, res) => {
    const personasRaw = req.query.personas as string | undefined;
    let personas: number | undefined;
    if (personasRaw !== undefined && personasRaw !== '') {
      personas = Number(personasRaw);
      if (!Number.isInteger(personas) || personas < 1 || personas > 100) {
        throw new AppError(
          400,
          'El parámetro personas debe ser un entero entre 1 y 100.',
        );
      }
    }
    const diag = await obtenerDiagnosticoAgente(personas);
    res.json(diag);
  }),
);

router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    if (typeof req.body?.mensaje !== 'string') {
      throw new AppError(400, 'El campo "mensaje" es obligatorio.');
    }

    const mensajeLimpio = req.body.mensaje
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .trim();

    if (mensajeLimpio.length === 0) {
      throw new AppError(400, 'Escribe un mensaje para consultar al ayudante.');
    }

    if (mensajeLimpio.length > MAX_MENSAJE_AGENTE_LENGTH) {
      throw new AppError(
        400,
        `El mensaje supera el máximo permitido de ${MAX_MENSAJE_AGENTE_LENGTH} caracteres.`,
      );
    }

    let personas: number | undefined;
    if (req.body?.personas !== undefined) {
      personas = Number(req.body.personas);
      if (!Number.isInteger(personas) || personas < 1 || personas > 100) {
        throw new AppError(
          400,
          'La cantidad de personas debe estar entre 1 y 100.',
        );
      }
    }

    const respuesta = await responderConsultaAgente({
      mensaje: mensajeLimpio,
      personas,
      miembroId: req.body?.miembroId ? String(req.body.miembroId) : undefined,
    });
    res.json(respuesta);
  }),
);

router.post(
  '/confirmar-despensa',
  asyncHandler(async (req, res) => {
    const items = req.body?.items;
    if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
      throw new AppError(
        400,
        'Debes confirmar entre 1 y 30 productos por operación.',
      );
    }
    const miembroId = req.body?.miembroId ? String(req.body.miembroId) : null;
    const resultado = await confirmarActualizacionDespensa(items, miembroId);
    res.status(201).json(resultado);
  }),
);

export default router;
