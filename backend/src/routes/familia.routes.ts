import { Router } from 'express';
import {
  requireAuth,
  requireHogarAccess,
} from '../middleware/auth.middleware';
import {
  actualizarMiembroFamilia,
  consultarInvitacionPorCodigo,
  crearMiembroFamilia,
  eliminarMiembroFamilia,
  obtenerFamiliaActual,
  regenerarEnlaceFamiliar,
  unirseAHogarConCodigo,
} from '../services/familia.service';
import { asyncHandler } from '../utils/errors';

const router = Router();

// Consulta y aceptación de invitación por código secreto (antes de pertenecer al hogar):
// nunca acepta hogarId del cliente; solo resuelve por el código único del Principal.
router.get(
  '/invitacion/:codigo',
  asyncHandler(async (req, res) => {
    const info = await consultarInvitacionPorCodigo(String(req.params.codigo));
    res.json(info);
  }),
);

router.post(
  '/unirse',
  requireAuth,
  asyncHandler(async (req, res) => {
    const codigo = String(req.body?.codigo ?? '');
    // Vincular siempre el authUserId real verificado por requireAuth si no es invitado
    const authUserId =
      req.authUser && !req.authUser.isGuest ? req.authUser.id : null;
    const email =
      req.authUser && !req.authUser.isGuest
        ? req.authUser.email
        : (req.body?.email ?? null);

    const resultado = await unirseAHogarConCodigo(codigo, {
      ...req.body,
      authUserId,
      email,
    });
    res.status(201).json(resultado);
  }),
);

// Todas las demás rutas de gestión familiar exigen autenticación + pertenencia al hogar
router.use(requireAuth, requireHogarAccess);

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const familia = await obtenerFamiliaActual();
    res.json(familia);
  }),
);

router.post(
  '/miembros',
  asyncHandler(async (req, res) => {
    const miembro = await crearMiembroFamilia(req.body);
    res.status(201).json(miembro);
  }),
);

router.patch(
  '/miembros/:id',
  asyncHandler(async (req, res) => {
    const miembro = await actualizarMiembroFamilia(
      String(req.params.id),
      req.body,
    );
    res.json(miembro);
  }),
);

router.delete(
  '/miembros/:id',
  asyncHandler(async (req, res) => {
    await eliminarMiembroFamilia(String(req.params.id));
    res.status(204).send();
  }),
);

router.post(
  '/regenerar-enlace',
  asyncHandler(async (_req, res) => {
    const resultado = await regenerarEnlaceFamiliar();
    res.json(resultado);
  }),
);

export default router;
