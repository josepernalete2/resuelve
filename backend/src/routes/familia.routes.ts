import { Router } from 'express';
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

router.get(
  '/invitacion/:codigo',
  asyncHandler(async (req, res) => {
    const info = await consultarInvitacionPorCodigo(String(req.params.codigo));
    res.json(info);
  }),
);

router.post(
  '/unirse',
  asyncHandler(async (req, res) => {
    const codigo = String(req.body?.codigo ?? '');
    const resultado = await unirseAHogarConCodigo(codigo, req.body);
    res.status(201).json(resultado);
  }),
);

export default router;
