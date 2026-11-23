import {
  CategoriaProducto,
  EstadoRapido,
  ListaCompraItem,
  OrigenListaCompra,
  Prisma,
  Producto,
  UnidadMedida,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { redondear } from '../utils/units';
import { obtenerHogarActual } from './hogar.service';

export type PrismaTx = Prisma.TransactionClient | typeof prisma;

export interface CrearProductoInput {
  nombre: string;
  categoria: CategoriaProducto;
  esComestible?: boolean;
  cantidadActual: number;
  unidad: UnidadMedida;
  stockMinimo: number;
  estadoRapido?: EstadoRapido | null;
  ultimoPrecioUnitario?: number;
}

export interface ActualizarProductoInput {
  nombre?: string;
  categoria?: CategoriaProducto;
  esComestible?: boolean;
  cantidadActual?: number;
  unidad?: UnidadMedida;
  stockMinimo?: number;
  estadoRapido?: EstadoRapido | null;
  ultimoPrecioUnitario?: number;
}

export interface AjustarProductoInput {
  delta?: number;
  cantidadActual?: number;
  estadoRapido?: EstadoRapido | null;
}

/**
 * Regla automática determinista:
 * Si el producto baja de su stockMinimo o pasa a estadoRapido = BAJO,
 * se agrega automáticamente a ListaCompraItem con origen STOCK_BAJO
 * siempre que no exista ya un ítem pendiente para ese producto.
 */
export async function verificarYAgregarStockBajo(
  tx: PrismaTx,
  producto: Producto,
): Promise<ListaCompraItem | null> {
  const estaBajoStock =
    producto.cantidadActual < producto.stockMinimo ||
    producto.estadoRapido === EstadoRapido.BAJO;

  if (!estaBajoStock) {
    return null;
  }

  const existente = await tx.listaCompraItem.findFirst({
    where: {
      hogarId: producto.hogarId,
      productoId: producto.id,
      comprado: false,
    },
  });

  if (existente) {
    return null;
  }

  const faltante = producto.stockMinimo - producto.cantidadActual;
  const cantidadSugerida =
    faltante > 0
      ? redondear(faltante, 3)
      : producto.stockMinimo > 0
        ? redondear(producto.stockMinimo, 3)
        : 1;

  return tx.listaCompraItem.create({
    data: {
      hogarId: producto.hogarId,
      productoId: producto.id,
      cantidadAComprar: cantidadSugerida,
      precioEstimadoUnitario: producto.ultimoPrecioUnitario,
      comprado: false,
      origen: OrigenListaCompra.STOCK_BAJO,
    },
  });
}

export async function listarProductos(
  categoria?: CategoriaProducto,
): Promise<Producto[]> {
  const hogar = await obtenerHogarActual();

  return prisma.producto.findMany({
    where: {
      hogarId: hogar.id,
      ...(categoria ? { categoria } : {}),
    },
    orderBy: [{ categoria: 'asc' }, { nombre: 'asc' }],
  });
}

export async function obtenerProductoPorId(id: string): Promise<Producto> {
  const producto = await prisma.producto.findUnique({ where: { id } });
  if (!producto) {
    throw new AppError(404, 'Producto no encontrado.');
  }
  return producto;
}

export async function crearProducto(
  input: CrearProductoInput,
): Promise<{ producto: Producto; agregadoAListaCompra: ListaCompraItem | null }> {
  const hogar = await obtenerHogarActual();

  if (!input.nombre || input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre del producto es obligatorio.');
  }
  if (!Object.values(CategoriaProducto).includes(input.categoria)) {
    throw new AppError(400, 'Categoría de producto inválida.');
  }
  if (!Object.values(UnidadMedida).includes(input.unidad)) {
    throw new AppError(400, 'Unidad de medida inválida.');
  }
  if (typeof input.cantidadActual !== 'number' || input.cantidadActual < 0) {
    throw new AppError(400, 'cantidadActual debe ser un número mayor o igual a 0.');
  }
  if (typeof input.stockMinimo !== 'number' || input.stockMinimo < 0) {
    throw new AppError(400, 'stockMinimo debe ser un número mayor o igual a 0.');
  }
  if (
    input.estadoRapido !== undefined &&
    input.estadoRapido !== null &&
    !Object.values(EstadoRapido).includes(input.estadoRapido)
  ) {
    throw new AppError(400, 'estadoRapido inválido.');
  }

  const esComestible =
    input.esComestible ?? input.categoria === CategoriaProducto.ALIMENTOS;

  return prisma.$transaction(async (tx) => {
    const producto = await tx.producto.create({
      data: {
        hogarId: hogar.id,
        nombre: input.nombre.trim(),
        categoria: input.categoria,
        esComestible,
        cantidadActual: redondear(input.cantidadActual, 3),
        unidad: input.unidad,
        stockMinimo: redondear(input.stockMinimo, 3),
        estadoRapido: input.estadoRapido ?? null,
        ultimoPrecioUnitario: input.ultimoPrecioUnitario ?? 0,
      },
    });

    const agregadoAListaCompra = await verificarYAgregarStockBajo(tx, producto);

    return { producto, agregadoAListaCompra };
  });
}

export async function actualizarProducto(
  id: string,
  input: ActualizarProductoInput,
): Promise<{ producto: Producto; agregadoAListaCompra: ListaCompraItem | null }> {
  await obtenerProductoPorId(id);

  if (input.nombre !== undefined && input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre del producto no puede estar vacío.');
  }
  if (
    input.categoria !== undefined &&
    !Object.values(CategoriaProducto).includes(input.categoria)
  ) {
    throw new AppError(400, 'Categoría de producto inválida.');
  }
  if (
    input.unidad !== undefined &&
    !Object.values(UnidadMedida).includes(input.unidad)
  ) {
    throw new AppError(400, 'Unidad de medida inválida.');
  }
  if (input.cantidadActual !== undefined && input.cantidadActual < 0) {
    throw new AppError(400, 'cantidadActual no puede ser negativa.');
  }
  if (input.stockMinimo !== undefined && input.stockMinimo < 0) {
    throw new AppError(400, 'stockMinimo no puede ser negativo.');
  }
  if (
    input.estadoRapido !== undefined &&
    input.estadoRapido !== null &&
    !Object.values(EstadoRapido).includes(input.estadoRapido)
  ) {
    throw new AppError(400, 'estadoRapido inválido.');
  }

  return prisma.$transaction(async (tx) => {
    const producto = await tx.producto.update({
      where: { id },
      data: {
        ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
        ...(input.categoria !== undefined ? { categoria: input.categoria } : {}),
        ...(input.esComestible !== undefined
          ? { esComestible: input.esComestible }
          : {}),
        ...(input.cantidadActual !== undefined
          ? { cantidadActual: redondear(input.cantidadActual, 3) }
          : {}),
        ...(input.unidad !== undefined ? { unidad: input.unidad } : {}),
        ...(input.stockMinimo !== undefined
          ? { stockMinimo: redondear(input.stockMinimo, 3) }
          : {}),
        ...(input.estadoRapido !== undefined
          ? { estadoRapido: input.estadoRapido }
          : {}),
        ...(input.ultimoPrecioUnitario !== undefined
          ? { ultimoPrecioUnitario: input.ultimoPrecioUnitario }
          : {}),
      },
    });

    const agregadoAListaCompra = await verificarYAgregarStockBajo(tx, producto);

    return { producto, agregadoAListaCompra };
  });
}

export async function ajustarProducto(
  id: string,
  input: AjustarProductoInput,
): Promise<{ producto: Producto; agregadoAListaCompra: ListaCompraItem | null }> {
  const actual = await obtenerProductoPorId(id);

  if (
    input.delta === undefined &&
    input.cantidadActual === undefined &&
    input.estadoRapido === undefined
  ) {
    throw new AppError(
      400,
      'Debe enviar delta, cantidadActual o estadoRapido para ajustar el producto.',
    );
  }

  if (
    input.estadoRapido !== undefined &&
    input.estadoRapido !== null &&
    !Object.values(EstadoRapido).includes(input.estadoRapido)
  ) {
    throw new AppError(400, 'estadoRapido inválido. Use LLENO, MEDIO o BAJO.');
  }

  let nuevaCantidad = actual.cantidadActual;
  if (input.cantidadActual !== undefined) {
    if (typeof input.cantidadActual !== 'number' || input.cantidadActual < 0) {
      throw new AppError(400, 'cantidadActual debe ser un número mayor o igual a 0.');
    }
    nuevaCantidad = redondear(input.cantidadActual, 3);
  } else if (input.delta !== undefined) {
    if (typeof input.delta !== 'number' || Number.isNaN(input.delta)) {
      throw new AppError(400, 'delta debe ser un número válido.');
    }
    nuevaCantidad = redondear(Math.max(0, actual.cantidadActual + input.delta), 3);
  }

  return prisma.$transaction(async (tx) => {
    const producto = await tx.producto.update({
      where: { id },
      data: {
        cantidadActual: nuevaCantidad,
        ...(input.estadoRapido !== undefined
          ? { estadoRapido: input.estadoRapido }
          : {}),
      },
    });

    const agregadoAListaCompra = await verificarYAgregarStockBajo(tx, producto);

    return { producto, agregadoAListaCompra };
  });
}

export async function eliminarProducto(id: string): Promise<void> {
  await obtenerProductoPorId(id);
  await prisma.producto.delete({ where: { id } });
}
