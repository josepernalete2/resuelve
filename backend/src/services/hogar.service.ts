import { Hogar } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { obtenerContextoSeguridad } from '../lib/requestContext';
import { AppError } from '../utils/errors';

export interface ActualizarHogarInput {
  nombre?: string;
  cantidadPersonasBase?: number;
  activarAseo?: boolean;
  activarMascotas?: boolean;
  monedaPrincipal?: string;
  tasaCambioReferencia?: number;
}

/**
 * Obtiene el hogar verificado por el middleware `requireHogarAccess` en el
 * contexto de la petición actual. Si se invoca desde un script interno sin
 * request HTTP, cae al primer hogar registrado.
 */
export async function obtenerHogarActual(): Promise<Hogar> {
  const ctx = obtenerContextoSeguridad();
  if (ctx?.hogar) {
    return ctx.hogar;
  }

  const hogar = await prisma.hogar.findFirst({
    orderBy: { createdAt: 'asc' },
  });

  if (hogar) {
    return hogar;
  }

  return prisma.hogar.create({
    data: {
      nombre: 'Mi Hogar',
      cantidadPersonasBase: 1,
      activarAseo: true,
      activarMascotas: false,
      monedaPrincipal: 'USD',
      tasaCambioReferencia: 1,
    },
  });
}

export async function actualizarHogar(
  input: ActualizarHogarInput,
): Promise<Hogar> {
  const hogar = await obtenerHogarActual();

  if (
    input.cantidadPersonasBase !== undefined &&
    (!Number.isInteger(input.cantidadPersonasBase) ||
      input.cantidadPersonasBase < 1 ||
      input.cantidadPersonasBase > 100)
  ) {
    throw new AppError(
      400,
      'cantidadPersonasBase debe ser un número entero entre 1 y 100.',
    );
  }

  if (
    input.tasaCambioReferencia !== undefined &&
    (typeof input.tasaCambioReferencia !== 'number' ||
      Number.isNaN(input.tasaCambioReferencia) ||
      input.tasaCambioReferencia <= 0)
  ) {
    throw new AppError(
      400,
      'tasaCambioReferencia debe ser un número mayor a 0.',
    );
  }

  if (input.nombre !== undefined && input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre del hogar no puede estar vacío.');
  }

  if (
    input.monedaPrincipal !== undefined &&
    input.monedaPrincipal.trim().length === 0
  ) {
    throw new AppError(400, 'monedaPrincipal no puede estar vacío.');
  }

  return prisma.hogar.update({
    where: { id: hogar.id },
    data: {
      ...(input.nombre !== undefined
        ? { nombre: input.nombre.trim().slice(0, 80) }
        : {}),
      ...(input.cantidadPersonasBase !== undefined
        ? { cantidadPersonasBase: input.cantidadPersonasBase }
        : {}),
      ...(input.activarAseo !== undefined
        ? { activarAseo: input.activarAseo }
        : {}),
      ...(input.activarMascotas !== undefined
        ? { activarMascotas: input.activarMascotas }
        : {}),
      ...(input.monedaPrincipal !== undefined
        ? {
            monedaPrincipal: input.monedaPrincipal
              .trim()
              .toUpperCase()
              .slice(0, 10),
          }
        : {}),
      ...(input.tasaCambioReferencia !== undefined
        ? { tasaCambioReferencia: input.tasaCambioReferencia }
        : {}),
    },
  });
}
