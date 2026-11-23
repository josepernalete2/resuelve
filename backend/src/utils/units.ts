import { UnidadMedida } from '@prisma/client';

export function normalizarNombre(nombre: string): string {
  return nombre
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function redondear(valor: number, decimales = 3): number {
  const factor = Math.pow(10, decimales);
  return Math.round((valor + Number.EPSILON) * factor) / factor;
}

/**
 * Convierte de forma determinista entre unidades compatibles:
 * - KG <-> G (1 KG = 1000 G)
 * - L  <-> ML (1 L = 1000 ML)
 * - Misma unidad -> mismo valor
 * Retorna null si las unidades son incompatibles.
 */
export function convertirCantidad(
  cantidad: number,
  desde: UnidadMedida,
  hacia: UnidadMedida,
): number | null {
  if (desde === hacia) {
    return cantidad;
  }

  if (desde === UnidadMedida.KG && hacia === UnidadMedida.G) {
    return cantidad * 1000;
  }
  if (desde === UnidadMedida.G && hacia === UnidadMedida.KG) {
    return cantidad / 1000;
  }

  if (desde === UnidadMedida.L && hacia === UnidadMedida.ML) {
    return cantidad * 1000;
  }
  if (desde === UnidadMedida.ML && hacia === UnidadMedida.L) {
    return cantidad / 1000;
  }

  return null;
}
