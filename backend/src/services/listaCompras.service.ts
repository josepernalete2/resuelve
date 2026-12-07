import {
  CategoriaGasto,
  CategoriaProducto,
  EstadoRapido,
  OrigenListaCompra,
  Prisma,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { convertirCantidad, redondear } from '../utils/units';
import { obtenerHogarActual } from './hogar.service';
import { dispararPushAHogar } from './notificaciones.service';
import { evaluarRecetaContraInventario } from './recetas.service';

export interface AgregarItemListaInput {
  productoId: string;
  cantidadAComprar: number;
  precioEstimadoUnitario?: number;
  origen?: OrigenListaCompra;
  reportadoPorId?: string | null;
  nota?: string | null;
}

export interface ItemCompradoFinalizarInput {
  itemId: string;
  precioRealUnitario?: number;
  cantidadComprada?: number;
}

export async function obtenerListaCompras() {
  const hogar = await obtenerHogarActual();

  const items = await prisma.listaCompraItem.findMany({
    where: {
      hogarId: hogar.id,
      comprado: false,
    },
    include: {
      producto: true,
      reportadoPor: {
        select: { id: true, nombre: true, avatarEmoji: true },
      },
    },
    orderBy: [{ createdAt: 'asc' }],
  });

  const agrupados: Record<
    CategoriaProducto,
    Array<
      (typeof items)[number] & {
        subtotalEstimado: number;
      }
    >
  > = {
    ALIMENTOS: [],
    ASEO_LIMPIEZA: [],
    MASCOTAS: [],
  };

  let presupuestoEstimadoTotal = 0;

  for (const item of items) {
    const subtotalEstimado = redondear(
      item.cantidadAComprar * item.precioEstimadoUnitario,
      2,
    );
    presupuestoEstimadoTotal += subtotalEstimado;
    agrupados[item.producto.categoria].push({
      ...item,
      subtotalEstimado,
    });
  }

  presupuestoEstimadoTotal = redondear(presupuestoEstimadoTotal, 2);

  return {
    monedaPrincipal: hogar.monedaPrincipal,
    tasaCambioReferencia: hogar.tasaCambioReferencia,
    totalItems: items.length,
    presupuestoEstimadoTotal,
    presupuestoEstimadoMonedaLocal: redondear(
      presupuestoEstimadoTotal * hogar.tasaCambioReferencia,
      2,
    ),
    categorias: agrupados,
  };
}

export async function agregarItemLista(input: AgregarItemListaInput) {
  const hogar = await obtenerHogarActual();

  if (!input.productoId) {
    throw new AppError(400, 'productoId es obligatorio.');
  }
  if (typeof input.cantidadAComprar !== 'number' || input.cantidadAComprar <= 0) {
    throw new AppError(400, 'cantidadAComprar debe ser mayor a 0.');
  }
  if (
    input.origen !== undefined &&
    !Object.values(OrigenListaCompra).includes(input.origen)
  ) {
    throw new AppError(400, 'origen inválido. Use STOCK_BAJO, RECETA o MANUAL.');
  }

  const producto = await prisma.producto.findFirst({
    where: { id: input.productoId, hogarId: hogar.id },
  });
  if (!producto) {
    throw new AppError(404, 'Producto no encontrado en el hogar.');
  }

  const precioEstimado =
    input.precioEstimadoUnitario !== undefined
      ? input.precioEstimadoUnitario
      : producto.ultimoPrecioUnitario;

  const existente = await prisma.listaCompraItem.findFirst({
    where: {
      hogarId: hogar.id,
      productoId: producto.id,
      comprado: false,
    },
  });

  if (existente) {
    const actualizado = await prisma.listaCompraItem.update({
      where: { id: existente.id },
      data: {
        cantidadAComprar: redondear(
          existente.cantidadAComprar + input.cantidadAComprar,
          3,
        ),
        precioEstimadoUnitario: precioEstimado,
        ...(input.reportadoPorId ? { reportadoPorId: input.reportadoPorId } : {}),
        ...(input.nota !== undefined
          ? { nota: input.nota ? input.nota.trim() : null }
          : {}),
      },
      include: {
        producto: true,
        reportadoPor: { select: { id: true, nombre: true, avatarEmoji: true } },
      },
    });

    const autor = actualizado.reportadoPor
      ? `${actualizado.reportadoPor.avatarEmoji} ${actualizado.reportadoPor.nombre}`
      : 'Un familiar';
    dispararPushAHogar(hogar.id, {
      title: '🛒 Lista de compras actualizada',
      body: `${autor} sumó ${producto.nombre} a la hoja de compras.`,
      url: '/compras',
      tag: `compras-${producto.id}`,
    });

    return actualizado;
  }

  const creado = await prisma.listaCompraItem.create({
    data: {
      hogarId: hogar.id,
      productoId: producto.id,
      reportadoPorId: input.reportadoPorId ?? null,
      nota: input.nota ? input.nota.trim() : null,
      cantidadAComprar: redondear(input.cantidadAComprar, 3),
      precioEstimadoUnitario: precioEstimado,
      comprado: false,
      origen: input.origen ?? OrigenListaCompra.MANUAL,
    },
    include: {
      producto: true,
      reportadoPor: { select: { id: true, nombre: true, avatarEmoji: true } },
    },
  });

  const autor = creado.reportadoPor
    ? `${creado.reportadoPor.avatarEmoji} ${creado.reportadoPor.nombre}`
    : 'Un familiar';
  dispararPushAHogar(hogar.id, {
    title: '🛒 Nuevo en la lista de compras',
    body: `${autor} anotó ${producto.nombre} (${creado.cantidadAComprar} ${producto.unidad.toLowerCase()}).`,
    url: '/compras',
    tag: `compras-${producto.id}`,
  });

  return creado;
}

export async function agregarFaltantesDeReceta(
  recetaId: string,
  personasParam?: number,
  reportadoPorId?: string | null,
) {
  const hogar = await obtenerHogarActual();
  const personas = personasParam ?? hogar.cantidadPersonasBase;

  if (!Number.isInteger(personas) || personas < 1) {
    throw new AppError(400, 'personas debe ser un entero mayor o igual a 1.');
  }

  const [receta, productosComestibles] = await Promise.all([
    prisma.receta.findFirst({
      where: {
        id: recetaId,
        OR: [{ hogarId: hogar.id }, { hogarId: null }],
      },
      include: { ingredientes: true },
    }),
    prisma.producto.findMany({
      where: { hogarId: hogar.id, esComestible: true },
    }),
  ]);

  if (!receta) {
    throw new AppError(404, 'Receta no encontrada.');
  }

  const evaluacion = evaluarRecetaContraInventario(
    receta,
    productosComestibles,
    personas,
  );

  if (evaluacion.ingredientesFaltantes.length === 0) {
    return {
      mensaje: 'No faltan ingredientes para esta receta.',
      itemsAgregados: [],
      ingredientesSinProductoEnInventario: [],
    };
  }

  const porId = new Map(productosComestibles.map((p) => [p.id, p]));
  const itemsAgregados = [];
  const ingredientesSinProductoEnInventario: string[] = [];

  for (const faltante of evaluacion.ingredientesFaltantes) {
    const producto = faltante.productoId
      ? porId.get(faltante.productoId)
      : undefined;

    if (!producto) {
      ingredientesSinProductoEnInventario.push(faltante.nombreIngrediente);
      continue;
    }

    const cantidadEnUnidadProducto =
      convertirCantidad(
        faltante.cantidadFaltante,
        faltante.unidad,
        producto.unidad,
        producto.densidad,
      ) ?? faltante.cantidadFaltante;

    const item = await agregarItemLista({
      productoId: producto.id,
      cantidadAComprar: redondear(Math.max(0.01, cantidadEnUnidadProducto), 3),
      precioEstimadoUnitario: producto.ultimoPrecioUnitario,
      origen: OrigenListaCompra.RECETA,
      reportadoPorId: reportadoPorId ?? null,
    });
    itemsAgregados.push(item);
  }

  return {
    recetaId: receta.id,
    recetaNombre: receta.nombre,
    personas,
    itemsAgregados,
    ingredientesSinProductoEnInventario,
  };
}

export async function actualizarItemLista(
  id: string,
  input: {
    cantidadAComprar?: number;
    precioEstimadoUnitario?: number;
    comprado?: boolean;
  },
) {
  const hogar = await obtenerHogarActual();
  const existente = await prisma.listaCompraItem.findFirst({
    where: { id, hogarId: hogar.id },
  });
  if (!existente) {
    throw new AppError(404, 'Ítem de lista de compras no encontrado.');
  }

  if (input.cantidadAComprar !== undefined && input.cantidadAComprar <= 0) {
    throw new AppError(400, 'cantidadAComprar debe ser mayor a 0.');
  }
  if (
    input.precioEstimadoUnitario !== undefined &&
    input.precioEstimadoUnitario < 0
  ) {
    throw new AppError(400, 'precioEstimadoUnitario no puede ser negativo.');
  }

  return prisma.listaCompraItem.update({
    where: { id },
    data: {
      ...(input.cantidadAComprar !== undefined
        ? { cantidadAComprar: redondear(input.cantidadAComprar, 3) }
        : {}),
      ...(input.precioEstimadoUnitario !== undefined
        ? { precioEstimadoUnitario: input.precioEstimadoUnitario }
        : {}),
      ...(input.comprado !== undefined ? { comprado: input.comprado } : {}),
    },
    include: {
      producto: true,
      reportadoPor: { select: { id: true, nombre: true, avatarEmoji: true } },
    },
  });
}

export async function eliminarItemLista(id: string): Promise<void> {
  const hogar = await obtenerHogarActual();
  const existente = await prisma.listaCompraItem.findFirst({
    where: { id, hogarId: hogar.id },
  });
  if (!existente) {
    throw new AppError(404, 'Ítem de lista de compras no encontrado.');
  }
  await prisma.listaCompraItem.delete({ where: { id } });
}

export async function finalizarCompra(
  itemsInput: ItemCompradoFinalizarInput[],
  pagadoPorId?: string | null,
) {
  if (!Array.isArray(itemsInput) || itemsInput.length === 0) {
    throw new AppError(
      400,
      'Debe enviar al menos un ítem comprado para finalizar la compra.',
    );
  }

  const hogar = await obtenerHogarActual();
  const ids = itemsInput.map((i) => i.itemId);

  return prisma.$transaction(async (tx) => {
    const itemsDb = await tx.listaCompraItem.findMany({
      where: {
        id: { in: ids },
        hogarId: hogar.id,
      },
      include: { producto: true },
    });

    if (itemsDb.length === 0) {
      throw new AppError(
        404,
        'No se encontraron los ítems especificados en la lista de compras.',
      );
    }

    const inputPorId = new Map(itemsInput.map((i) => [i.itemId, i]));
    const categoriasPresentes = new Set<CategoriaProducto>();
    const detalleGasto: Array<{
      productoId: string;
      nombre: string;
      categoria: CategoriaProducto;
      cantidad: number;
      unidad: string;
      precioUnitario: number;
      subtotal: number;
    }> = [];
    const productosActualizados = [];
    let montoTotal = 0;

    for (const item of itemsDb) {
      const datos = inputPorId.get(item.id);
      const cantidadComprada =
        datos?.cantidadComprada !== undefined
          ? datos.cantidadComprada
          : item.cantidadAComprar;
      const precioUnitario =
        datos?.precioRealUnitario !== undefined
          ? datos.precioRealUnitario
          : item.precioEstimadoUnitario;

      if (cantidadComprada <= 0) {
        throw new AppError(
          400,
          `La cantidad comprada para "${item.producto.nombre}" debe ser mayor a 0.`,
        );
      }
      if (precioUnitario < 0) {
        throw new AppError(
          400,
          `El precio real para "${item.producto.nombre}" no puede ser negativo.`,
        );
      }

      const nuevaCantidad = redondear(
        item.producto.cantidadActual + cantidadComprada,
        3,
      );

      let nuevoEstadoRapido = item.producto.estadoRapido;
      if (item.producto.estadoRapido !== null) {
        nuevoEstadoRapido =
          nuevaCantidad >= item.producto.stockMinimo
            ? EstadoRapido.LLENO
            : EstadoRapido.MEDIO;
      }

      const productoActualizado = await tx.producto.update({
        where: { id: item.productoId },
        data: {
          cantidadActual: nuevaCantidad,
          ultimoPrecioUnitario: precioUnitario,
          estadoRapido: nuevoEstadoRapido,
        },
      });
      productosActualizados.push(productoActualizado);

      const subtotal = redondear(cantidadComprada * precioUnitario, 2);
      montoTotal += subtotal;
      categoriasPresentes.add(item.producto.categoria);

      detalleGasto.push({
        productoId: item.productoId,
        nombre: item.producto.nombre,
        categoria: item.producto.categoria,
        cantidad: redondear(cantidadComprada, 3),
        unidad: item.producto.unidad,
        precioUnitario,
        subtotal,
      });
    }

    montoTotal = redondear(montoTotal, 2);

    let categoriaGasto: CategoriaGasto;
    if (categoriasPresentes.size === 1) {
      const [unica] = Array.from(categoriasPresentes);
      categoriaGasto = unica as CategoriaGasto;
    } else {
      categoriaGasto = CategoriaGasto.MIXTO;
    }

    const gasto = await tx.gasto.create({
      data: {
        hogarId: hogar.id,
        pagadoPorId: pagadoPorId ?? null,
        montoTotal,
        categoria: categoriaGasto,
        detalle: detalleGasto as Prisma.InputJsonValue,
      },
      include: {
        pagadoPor: { select: { id: true, nombre: true, avatarEmoji: true } },
      },
    });

    await tx.listaCompraItem.deleteMany({
      where: {
        id: { in: itemsDb.map((i) => i.id) },
      },
    });

    return {
      gasto,
      itemsProcesados: itemsDb.length,
      productosActualizados,
    };
  });
}
