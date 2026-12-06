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
 * - Masa (KG/G) <-> Volumen (L/ML) usando densidad en g/ml (por defecto 1.0)
 * - Misma unidad -> mismo valor
 * Retorna null si las unidades son incompatibles.
 */
export function convertirCantidad(
  cantidad: number,
  desde: UnidadMedida,
  hacia: UnidadMedida,
  densidad?: number | null,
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

  const d = densidad !== undefined && densidad !== null && densidad > 0 ? densidad : 1.0;

  if (
    (desde === UnidadMedida.KG || desde === UnidadMedida.G) &&
    (hacia === UnidadMedida.L || hacia === UnidadMedida.ML)
  ) {
    const gramos = desde === UnidadMedida.KG ? cantidad * 1000 : cantidad;
    const ml = gramos / d;
    return hacia === UnidadMedida.L ? ml / 1000 : ml;
  }

  if (
    (desde === UnidadMedida.L || desde === UnidadMedida.ML) &&
    (hacia === UnidadMedida.KG || hacia === UnidadMedida.G)
  ) {
    const ml = desde === UnidadMedida.L ? cantidad * 1000 : cantidad;
    const gramos = ml * d;
    return hacia === UnidadMedida.KG ? gramos / 1000 : gramos;
  }

  return null;
}
