import { CategoriaGasto, CategoriaProducto } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { redondear } from '../utils/units';
import { obtenerHogarActual } from './hogar.service';

interface DetalleProductoGasto {
  productoId?: string;
  nombre?: string;
  categoria?: CategoriaProducto;
  cantidad?: number;
  unidad?: string;
  precioUnitario?: number;
  subtotal?: number;
}

export async function obtenerGastosMes(anioParam?: number, mesParam?: number) {
  const hogar = await obtenerHogarActual();
  const ahora = new Date();
  const anio = anioParam ?? ahora.getFullYear();
  const mes = mesParam ?? ahora.getMonth() + 1; // 1-12

  if (!Number.isInteger(anio) || anio < 2000 || anio > 2100) {
    throw new AppError(400, 'El año especificado no es válido.');
  }
  if (!Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new AppError(400, 'El mes debe estar entre 1 y 12.');
  }

  const inicioMes = new Date(anio, mes - 1, 1, 0, 0, 0, 0);
  const finMes = new Date(anio, mes, 1, 0, 0, 0, 0);

  const gastos = await prisma.gasto.findMany({
    where: {
      hogarId: hogar.id,
      fecha: {
        gte: inicioMes,
        lt: finMes,
      },
    },
    orderBy: { fecha: 'desc' },
  });

  const totalesPorCategoria: Record<CategoriaProducto, number> = {
    ALIMENTOS: 0,
    ASEO_LIMPIEZA: 0,
    MASCOTAS: 0,
  };

  let totalMes = 0;

  for (const gasto of gastos) {
    totalMes += gasto.montoTotal;

    if (gasto.categoria !== CategoriaGasto.MIXTO) {
      totalesPorCategoria[gasto.categoria as CategoriaProducto] +=
        gasto.montoTotal;
    } else if (Array.isArray(gasto.detalle)) {
      for (const item of gasto.detalle as DetalleProductoGasto[]) {
        if (
          item.categoria &&
          item.categoria in totalesPorCategoria &&
          typeof item.subtotal === 'number'
        ) {
          totalesPorCategoria[item.categoria] += item.subtotal;
        }
      }
    }
  }

  totalMes = redondear(totalMes, 2);
  totalesPorCategoria.ALIMENTOS = redondear(totalesPorCategoria.ALIMENTOS, 2);
  totalesPorCategoria.ASEO_LIMPIEZA = redondear(
    totalesPorCategoria.ASEO_LIMPIEZA,
    2,
  );
  totalesPorCategoria.MASCOTAS = redondear(totalesPorCategoria.MASCOTAS, 2);

  return {
    anio,
    mes,
    monedaPrincipal: hogar.monedaPrincipal,
    tasaCambioReferencia: hogar.tasaCambioReferencia,
    totalMes,
    totalMesMonedaLocal: redondear(totalMes * hogar.tasaCambioReferencia, 2),
    totalesPorCategoria,
    cantidadRegistros: gastos.length,
    gastos,
  };
}
