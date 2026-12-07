import crypto from 'node:crypto';
import { MiembroHogar, RolMiembro } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { obtenerHogarActual } from './hogar.service';

export interface CrearMiembroInput {
  nombre: string;
  email?: string | null;
  authUserId?: string | null;
  avatarEmoji?: string;
  rol?: RolMiembro;
  alergias?: string[];
  noLeGusta?: string[];
}

export interface ActualizarMiembroInput {
  nombre?: string;
  email?: string | null;
  avatarEmoji?: string;
  alergias?: string[];
  noLeGusta?: string[];
}

function generarCodigoLegible(): string {
  const alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let sufijo = '';
  for (let i = 0; i < 6; i++) {
    sufijo += alfabeto[bytes[i] % alfabeto.length];
  }
  return `CASA-${sufijo}`;
}

function limpiarListaTexto(lista?: string[]): string[] {
  if (!Array.isArray(lista)) return [];
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const item of lista) {
    if (typeof item !== 'string') continue;
    const limpio = item.trim();
    if (!limpio) continue;
    const clave = limpio.toLowerCase();
    if (!vistos.has(clave)) {
      vistos.add(clave);
      resultado.push(limpio);
    }
  }
  return resultado;
}

export async function asegurarCodigoInvitacion(hogarId: string): Promise<string> {
  const hogar = await prisma.hogar.findUnique({ where: { id: hogarId } });
  if (!hogar) {
    throw new AppError(404, 'Hogar no encontrado.');
  }
  if (hogar.codigoInvitacion) {
    return hogar.codigoInvitacion;
  }

  for (let intento = 0; intento < 5; intento++) {
    const codigo = generarCodigoLegible();
    const ocupado = await prisma.hogar.findUnique({
      where: { codigoInvitacion: codigo },
    });
    if (!ocupado) {
      const actualizado = await prisma.hogar.update({
        where: { id: hogarId },
        data: { codigoInvitacion: codigo },
      });
      return actualizado.codigoInvitacion!;
    }
  }

  throw new AppError(500, 'No se pudo generar un código de invitación único.');
}

/**
 * Garantiza que todo hogar tenga siempre al menos 1 usuario PRINCIPAL.
 */
export async function obtenerFamiliaActual() {
  const hogar = await obtenerHogarActual();
  const codigoInvitacion = await asegurarCodigoInvitacion(hogar.id);

  let miembros = await prisma.miembroHogar.findMany({
    where: { hogarId: hogar.id },
    orderBy: [{ rol: 'asc' }, { createdAt: 'asc' }],
  });

  if (miembros.length === 0) {
    const principal = await prisma.miembroHogar.create({
      data: {
        hogarId: hogar.id,
        nombre: 'Admin del Hogar',
        avatarEmoji: '👑',
        rol: RolMiembro.PRINCIPAL,
        alergias: [],
        noLeGusta: [],
      },
    });
    miembros = [principal];
  } else if (!miembros.some((m) => m.rol === RolMiembro.PRINCIPAL)) {
    const promovido = await prisma.miembroHogar.update({
      where: { id: miembros[0].id },
      data: { rol: RolMiembro.PRINCIPAL },
    });
    miembros = [promovido, ...miembros.slice(1)];
  }

  return {
    hogarId: hogar.id,
    hogarNombre: hogar.nombre,
    codigoInvitacion,
    miembros,
  };
}

export async function crearMiembroFamilia(
  input: CrearMiembroInput,
): Promise<MiembroHogar> {
  const familia = await obtenerFamiliaActual();

  if (!input.nombre || input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre del familiar es obligatorio.');
  }

  // Solo puede haber un PRINCIPAL activo; si piden PRINCIPAL y ya existe, se crea como MIEMBRO
  const yaHayPrincipal = familia.miembros.some(
    (m) => m.rol === RolMiembro.PRINCIPAL,
  );
  const rolFinal =
    input.rol === RolMiembro.PRINCIPAL && !yaHayPrincipal
      ? RolMiembro.PRINCIPAL
      : RolMiembro.MIEMBRO;

  const nuevo = await prisma.miembroHogar.create({
    data: {
      hogarId: familia.hogarId,
      nombre: input.nombre.trim(),
      email: input.email?.trim().toLowerCase() || null,
      authUserId: input.authUserId?.trim() || null,
      avatarEmoji: input.avatarEmoji?.trim() || '🧑',
      rol: rolFinal,
      alergias: limpiarListaTexto(input.alergias),
      noLeGusta: limpiarListaTexto(input.noLeGusta),
    },
  });

  // Sincronizar cantidadPersonasBase si la familia crece por encima del valor actual
  const totalMiembros = familia.miembros.length + 1;
  const hogarActual = await obtenerHogarActual();
  if (totalMiembros > hogarActual.cantidadPersonasBase) {
    await prisma.hogar.update({
      where: { id: familia.hogarId },
      data: { cantidadPersonasBase: totalMiembros },
    });
  }

  return nuevo;
}

export async function actualizarMiembroFamilia(
  id: string,
  input: ActualizarMiembroInput,
): Promise<MiembroHogar> {
  const hogar = await obtenerHogarActual();
  const existente = await prisma.miembroHogar.findFirst({
    where: { id, hogarId: hogar.id },
  });
  if (!existente) {
    throw new AppError(404, 'Miembro de la familia no encontrado.');
  }

  if (input.nombre !== undefined && input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre no puede estar vacío.');
  }

  return prisma.miembroHogar.update({
    where: { id },
    data: {
      ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
      ...(input.email !== undefined
        ? { email: input.email ? input.email.trim().toLowerCase() : null }
        : {}),
      ...(input.avatarEmoji !== undefined
        ? { avatarEmoji: input.avatarEmoji.trim() || '🧑' }
        : {}),
      ...(input.alergias !== undefined
        ? { alergias: limpiarListaTexto(input.alergias) }
        : {}),
      ...(input.noLeGusta !== undefined
        ? { noLeGusta: limpiarListaTexto(input.noLeGusta) }
        : {}),
    },
  });
}

export async function eliminarMiembroFamilia(id: string): Promise<void> {
  const hogar = await obtenerHogarActual();
  const existente = await prisma.miembroHogar.findFirst({
    where: { id, hogarId: hogar.id },
  });
  if (!existente) {
    throw new AppError(404, 'Miembro de la familia no encontrado.');
  }
  if (existente.rol === RolMiembro.PRINCIPAL) {
    throw new AppError(
      400,
      'No se puede eliminar al usuario principal del hogar.',
    );
  }
  await prisma.miembroHogar.delete({ where: { id } });
}

export async function regenerarEnlaceFamiliar(): Promise<{
  codigoInvitacion: string;
}> {
  const hogar = await obtenerHogarActual();
  const nuevoCodigo = generarCodigoLegible();

  const actualizado = await prisma.hogar.update({
    where: { id: hogar.id },
    data: { codigoInvitacion: nuevoCodigo },
  });

  return { codigoInvitacion: actualizado.codigoInvitacion! };
}

export async function consultarInvitacionPorCodigo(codigoRaw: string) {
  const codigo = codigoRaw.trim().toUpperCase();
  const hogar = await prisma.hogar.findUnique({
    where: { codigoInvitacion: codigo },
    include: {
      miembros: {
        orderBy: [{ rol: 'asc' }, { createdAt: 'asc' }],
        select: {
          id: true,
          nombre: true,
          avatarEmoji: true,
          rol: true,
        },
      },
    },
  });

  if (!hogar) {
    throw new AppError(
      404,
      'El enlace o código de invitación no es válido o fue renovado por el usuario principal.',
    );
  }

  const principal = hogar.miembros.find((m) => m.rol === RolMiembro.PRINCIPAL);

  return {
    hogarId: hogar.id,
    hogarNombre: hogar.nombre,
    codigoInvitacion: codigo,
    anfitrionPrincipal: principal?.nombre ?? 'Usuario Principal',
    miembrosActuales: hogar.miembros,
  };
}

export async function unirseAHogarConCodigo(
  codigoRaw: string,
  datos: CrearMiembroInput,
) {
  const info = await consultarInvitacionPorCodigo(codigoRaw);

  if (!datos.nombre || datos.nombre.trim().length === 0) {
    throw new AppError(400, 'Escribe tu nombre para unirte a la familia.');
  }

  const miembro = await prisma.miembroHogar.create({
    data: {
      hogarId: info.hogarId,
      nombre: datos.nombre.trim(),
      email: datos.email?.trim().toLowerCase() || null,
      authUserId: datos.authUserId?.trim() || null,
      avatarEmoji: datos.avatarEmoji?.trim() || '🙂',
      rol: RolMiembro.MIEMBRO,
      alergias: limpiarListaTexto(datos.alergias),
      noLeGusta: limpiarListaTexto(datos.noLeGusta),
    },
  });

  const totalMiembros = await prisma.miembroHogar.count({
    where: { hogarId: info.hogarId },
  });
  const hogarActual = await prisma.hogar.findUnique({
    where: { id: info.hogarId },
  });
  if (hogarActual && totalMiembros > hogarActual.cantidadPersonasBase) {
    await prisma.hogar.update({
      where: { id: info.hogarId },
      data: { cantidadPersonasBase: totalMiembros },
    });
  }

  return {
    hogarId: info.hogarId,
    hogarNombre: info.hogarNombre,
    miembro,
  };
}
