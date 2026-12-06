import { CategoriaGasto, CategoriaProducto } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { redondear } from '../utils/units';
import { obtenerFamiliaActual } from './familia.service';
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
  const [hogar, familia] = await Promise.all([
    obtenerHogarActual(),
    obtenerFamiliaActual(),
  ]);
  const ahora = new Date();
  const anio = anioParam ?? ahora.getFullYear();
  const mes = mesParam ?? ahora.getMonth() + 1;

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
    include: {
      pagadoPor: {
        select: { id: true, nombre: true, avatarEmoji: true, rol: true },
      },
    },
    orderBy: { fecha: 'desc' },
  });

  const totalesPorCategoria: Record<CategoriaProducto, number> = {
    ALIMENTOS: 0,
    ASEO_LIMPIEZA: 0,
    MASCOTAS: 0,
  };

  const mapaPorMiembro = new Map<
    string,
    {
      miembroId: string | null;
      nombre: string;
      avatarEmoji: string;
      totalUSD: number;
      cantidadCompras: number;
    }
  >();

  for (const m of familia.miembros) {
    mapaPorMiembro.set(m.id, {
      miembroId: m.id,
      nombre: m.nombre,
      avatarEmoji: m.avatarEmoji,
      totalUSD: 0,
      cantidadCompras: 0,
    });
  }

  let totalMes = 0;

  for (const gasto of gastos) {
    totalMes += gasto.montoTotal;

    if (gasto.pagadoPor) {
      const reg = mapaPorMiembro.get(gasto.pagadoPor.id) ?? {
        miembroId: gasto.pagadoPor.id,
        nombre: gasto.pagadoPor.nombre,
        avatarEmoji: gasto.pagadoPor.avatarEmoji,
        totalUSD: 0,
        cantidadCompras: 0,
      };
      reg.totalUSD = redondear(reg.totalUSD + gasto.montoTotal, 2);
      reg.cantidadCompras += 1;
      mapaPorMiembro.set(gasto.pagadoPor.id, reg);
    } else {
      const regComun = mapaPorMiembro.get('sin-asignar') ?? {
        miembroId: null,
        nombre: 'Fondo común del hogar',
        avatarEmoji: '🏠',
        totalUSD: 0,
        cantidadCompras: 0,
      };
      regComun.totalUSD = redondear(regComun.totalUSD + gasto.montoTotal, 2);
      regComun.cantidadCompras += 1;
      mapaPorMiembro.set('sin-asignar', regComun);
    }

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

  const gastosPorMiembro = Array.from(mapaPorMiembro.values()).sort(
    (a, b) => b.totalUSD - a.totalUSD,
  );

  return {
    anio,
    mes,
    monedaPrincipal: hogar.monedaPrincipal,
    tasaCambioReferencia: hogar.tasaCambioReferencia,
    totalMes,
    totalMesMonedaLocal: redondear(totalMes * hogar.tasaCambioReferencia, 2),
    totalesPorCategoria,
    gastosPorMiembro,
    cantidadRegistros: gastos.length,
    gastos,
  };
}
