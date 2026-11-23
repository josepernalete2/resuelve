import { Hogar } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';

export interface ActualizarHogarInput {
  nombre?: string;
  cantidadPersonasBase?: number;
  activarAseo?: boolean;
  activarMascotas?: boolean;
  monedaPrincipal?: string;
  tasaCambioReferencia?: number;
}

export async function obtenerHogarActual(): Promise<Hogar> {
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
      input.cantidadPersonasBase < 1)
  ) {
    throw new AppError(
      400,
      'cantidadPersonasBase debe ser un número entero mayor o igual a 1.',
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
      ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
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
        ? { monedaPrincipal: input.monedaPrincipal.trim().toUpperCase() }
        : {}),
      ...(input.tasaCambioReferencia !== undefined
        ? { tasaCambioReferencia: input.tasaCambioReferencia }
        : {}),
    },
  });
}
