import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import { obtenerHogarActual } from '../services/hogar.service';
import {
  eliminarSuscripcionPush,
  enviarPushAHogar,
  guardarSuscripcionPush,
  obtenerVapidPublicKey,
} from '../services/notificaciones.service';
import { asyncHandler } from '../utils/errors';

const router = Router();
router.use(requireAuth, requireHogarAccess);

router.get(
  '/vapid-public-key',
  asyncHandler(async (_req, res) => {
    res.json({ publicKey: obtenerVapidPublicKey() });
  }),
);

router.post(
  '/suscribir',
  asyncHandler(async (req, res) => {
    const sub = await guardarSuscripcionPush({
      endpoint: String(req.body?.endpoint ?? ''),
      keys: {
        p256dh: String(req.body?.keys?.p256dh ?? ''),
        auth: String(req.body?.keys?.auth ?? ''),
      },
      miembroId: req.body?.miembroId ? String(req.body.miembroId) : null,
      authUserId: req.body?.authUserId ? String(req.body.authUserId) : null,
      userAgent: req.headers['user-agent'] ?? null,
    });
    res.status(201).json({ id: sub.id, ok: true });
  }),
);

router.post(
  '/desuscribir',
  asyncHandler(async (req, res) => {
    await eliminarSuscripcionPush(String(req.body?.endpoint ?? ''));
    res.json({ ok: true });
  }),
);

router.post(
  '/probar',
  asyncHandler(async (_req, res) => {
    const hogar = await obtenerHogarActual();
    const resultado = await enviarPushAHogar(hogar.id, {
      title: '🏡 Avisos de Resuelve activos',
      body: 'Te avisaremos cuando falte algo en la despensa o alguien anote en Compras.',
      url: '/',
      tag: 'resuelve-test',
    });
    res.json(resultado);
  }),
);

export default router;
