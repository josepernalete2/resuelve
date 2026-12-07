import {
  DificultadReceta,
  EpocaReceta,
  ListaCompraItem,
  Producto,
  Receta,
  RecetaIngrediente,
  UnidadMedida,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { AppError } from '../utils/errors';
import { resolverImagenReceta } from '../utils/imagenes';
import {
  buscarMejorProductoParaIngrediente,
  sugerirSustitutosDeterministas,
  type TipoCoincidencia,
} from '../utils/matching';
import {
  convertirCantidad,
  normalizarNombre,
  redondear,
} from '../utils/units';
import { obtenerHogarActual } from './hogar.service';
import { verificarYAgregarStockBajo } from './inventario.service';

export type EstadoDisponibilidadReceta =
  | 'LISTA_PARA_COCINAR'
  | 'CASI_LISTA'
  | 'FALTAN_INGREDIENTES';

export interface IngredienteInput {
  productoId?: string | null;
  nombreIngrediente: string;
  cantidadRequerida: number;
  unidad: UnidadMedida;
  sustitutos?: string[];
}

export interface CrearRecetaInput {
  nombre: string;
  descripcion: string;
  dificultad: DificultadReceta;
  epoca: EpocaReceta;
  porcionesBase: number;
  pasos: string[];
  imagenUrl?: string | null;
  caloriasPorPorcion?: number | null;
  proteinas?: number | null;
  carbos?: number | null;
  grasas?: number | null;
  ingredientes: IngredienteInput[];
}

export type ActualizarRecetaInput = Partial<CrearRecetaInput>;

export interface DetalleIngredienteEvaluado {
  ingredienteId: string;
  productoId: string | null;
  nombreIngrediente: string;
  nombreProducto: string | null;
  cantidadRequerida: number;
  cantidadDisponible: number;
  cantidadFaltante: number;
  unidad: UnidadMedida;
  unidadCompatible: boolean;
  disponible: boolean;
  tipoCoincidencia?: TipoCoincidencia | null;
  sustitutosSugeridos: string[];
}

export interface SugerenciaReceta {
  receta: Receta & { ingredientes: RecetaIngrediente[] };
  personasSolicitadas: number;
  factorEscala: number;
  estado: EstadoDisponibilidadReceta;
  porcentajeDisponibilidad: number;
  totalIngredientes: number;
  ingredientesDisponibles: number;
  ingredientesFaltantesCount: number;
  ingredientesFaltantes: DetalleIngredienteEvaluado[];
  detalleIngredientes: DetalleIngredienteEvaluado[];
}

const PRIORIDAD_ESTADO: Record<EstadoDisponibilidadReceta, number> = {
  LISTA_PARA_COCINAR: 0,
  CASI_LISTA: 1,
  FALTAN_INGREDIENTES: 2,
};

function validarIngredientes(ingredientes: IngredienteInput[]): void {
  if (!Array.isArray(ingredientes) || ingredientes.length === 0) {
    throw new AppError(400, 'La receta debe tener al menos un ingrediente.');
  }
  for (const ing of ingredientes) {
    if (!ing.nombreIngrediente || ing.nombreIngrediente.trim().length === 0) {
      throw new AppError(400, 'Cada ingrediente debe tener un nombre.');
    }
    if (typeof ing.cantidadRequerida !== 'number' || ing.cantidadRequerida <= 0) {
      throw new AppError(
        400,
        `La cantidadRequerida de "${ing.nombreIngrediente}" debe ser mayor a 0.`,
      );
    }
    if (!Object.values(UnidadMedida).includes(ing.unidad)) {
      throw new AppError(
        400,
        `Unidad de medida inválida para "${ing.nombreIngrediente}".`,
      );
    }
  }
}

export async function listarRecetas(filtros?: {
  dificultad?: DificultadReceta;
  epoca?: EpocaReceta;
}) {
  const hogar = await obtenerHogarActual();

  const recetas = await prisma.receta.findMany({
    where: {
      OR: [{ hogarId: hogar.id }, { hogarId: null }],
      ...(filtros?.dificultad ? { dificultad: filtros.dificultad } : {}),
      ...(filtros?.epoca ? { epoca: filtros.epoca } : {}),
    },
    include: {
      ingredientes: {
        include: { producto: true },
      },
    },
    orderBy: { nombre: 'asc' },
  });

  return recetas.map((r) => ({
    ...r,
    imagenUrl: resolverImagenReceta(r),
  }));
}

export async function obtenerRecetaPorId(id: string) {
  const hogar = await obtenerHogarActual();
  const receta = await prisma.receta.findFirst({
    where: {
      id,
      OR: [{ hogarId: hogar.id }, { hogarId: null }],
    },
    include: {
      ingredientes: {
        include: { producto: true },
      },
    },
  });

  if (!receta) {
    throw new AppError(404, 'Receta no encontrada.');
  }
  return {
    ...receta,
    imagenUrl: resolverImagenReceta(receta),
  };
}

export async function crearReceta(input: CrearRecetaInput) {
  const hogar = await obtenerHogarActual();

  if (!input.nombre || input.nombre.trim().length === 0) {
    throw new AppError(400, 'El nombre de la receta es obligatorio.');
  }
  if (!input.descripcion || input.descripcion.trim().length === 0) {
    throw new AppError(400, 'La descripción de la receta es obligatoria.');
  }
  if (!Object.values(DificultadReceta).includes(input.dificultad)) {
    throw new AppError(400, 'Dificultad de receta inválida.');
  }
  if (!Object.values(EpocaReceta).includes(input.epoca)) {
    throw new AppError(400, 'Época de receta inválida.');
  }
  if (!Number.isInteger(input.porcionesBase) || input.porcionesBase < 1) {
    throw new AppError(400, 'porcionesBase debe ser un entero mayor o igual a 1.');
  }
  if (!Array.isArray(input.pasos) || input.pasos.length === 0) {
    throw new AppError(400, 'La receta debe incluir al menos un paso.');
  }
  validarIngredientes(input.ingredientes);

  const productosComestibles = await prisma.producto.findMany({
    where: { hogarId: hogar.id, esComestible: true },
  });

  return prisma.receta.create({
    data: {
      hogarId: hogar.id,
      nombre: input.nombre.trim(),
      descripcion: input.descripcion.trim(),
      dificultad: input.dificultad,
      epoca: input.epoca,
      porcionesBase: input.porcionesBase,
      pasos: input.pasos.map((p) => p.trim()).filter(Boolean),
      imagenUrl: input.imagenUrl?.trim() || null,
      caloriasPorPorcion: input.caloriasPorPorcion ?? null,
      proteinas: input.proteinas ?? null,
      carbos: input.carbos ?? null,
      grasas: input.grasas ?? null,
      ingredientes: {
        create: input.ingredientes.map((ing) => {
          const match = buscarMejorProductoParaIngrediente(
            {
              productoId: ing.productoId,
              nombreIngrediente: ing.nombreIngrediente,
            },
            productosComestibles,
          );
          return {
            productoId: ing.productoId ?? match?.producto.id ?? null,
            nombreIngrediente: normalizarNombre(ing.nombreIngrediente),
            cantidadRequerida: redondear(ing.cantidadRequerida, 3),
            unidad: ing.unidad,
            sustitutos: Array.isArray(ing.sustitutos)
              ? ing.sustitutos.map((s) => s.trim()).filter(Boolean)
              : [],
          };
        }),
      },
    },
    include: {
      ingredientes: { include: { producto: true } },
    },
  });
}

export async function actualizarReceta(id: string, input: ActualizarRecetaInput) {
  const hogar = await obtenerHogarActual();
  const actual = await obtenerRecetaPorId(id);
  if (actual.hogarId !== hogar.id) {
    throw new AppError(
      403,
      'No tienes permiso para modificar esta receta.',
    );
  }

  if (
    input.dificultad &&
    !Object.values(DificultadReceta).includes(input.dificultad)
  ) {
    throw new AppError(400, 'Dificultad de receta inválida.');
  }
  if (input.epoca && !Object.values(EpocaReceta).includes(input.epoca)) {
    throw new AppError(400, 'Época de receta inválida.');
  }
  if (
    input.porcionesBase !== undefined &&
    (!Number.isInteger(input.porcionesBase) || input.porcionesBase < 1)
  ) {
    throw new AppError(400, 'porcionesBase debe ser un entero mayor o igual a 1.');
  }

  let ingredientesUpdate:
    | {
        deleteMany: Record<string, never>;
        create: Array<{
          productoId: string | null;
          nombreIngrediente: string;
          cantidadRequerida: number;
          unidad: UnidadMedida;
          sustitutos: string[];
        }>;
      }
    | undefined;

  if (input.ingredientes !== undefined) {
    validarIngredientes(input.ingredientes);
    const hogar = await obtenerHogarActual();
    const productosComestibles = await prisma.producto.findMany({
      where: { hogarId: hogar.id, esComestible: true },
    });

    ingredientesUpdate = {
      deleteMany: {},
      create: input.ingredientes.map((ing) => {
        const match = buscarMejorProductoParaIngrediente(
          {
            productoId: ing.productoId,
            nombreIngrediente: ing.nombreIngrediente,
          },
          productosComestibles,
        );
        return {
          productoId: ing.productoId ?? match?.producto.id ?? null,
          nombreIngrediente: normalizarNombre(ing.nombreIngrediente),
          cantidadRequerida: redondear(ing.cantidadRequerida, 3),
          unidad: ing.unidad,
          sustitutos: Array.isArray(ing.sustitutos)
            ? ing.sustitutos.map((s) => s.trim()).filter(Boolean)
            : [],
        };
      }),
    };
  }

  return prisma.receta.update({
    where: { id: actual.id },
    data: {
      ...(input.nombre !== undefined ? { nombre: input.nombre.trim() } : {}),
      ...(input.descripcion !== undefined
        ? { descripcion: input.descripcion.trim() }
        : {}),
      ...(input.dificultad !== undefined ? { dificultad: input.dificultad } : {}),
      ...(input.epoca !== undefined ? { epoca: input.epoca } : {}),
      ...(input.porcionesBase !== undefined
        ? { porcionesBase: input.porcionesBase }
        : {}),
      ...(input.pasos !== undefined
        ? { pasos: input.pasos.map((p) => p.trim()).filter(Boolean) }
        : {}),
      ...(input.imagenUrl !== undefined
        ? { imagenUrl: input.imagenUrl ? input.imagenUrl.trim() : null }
        : {}),
      ...(input.caloriasPorPorcion !== undefined
        ? { caloriasPorPorcion: input.caloriasPorPorcion }
        : {}),
      ...(input.proteinas !== undefined ? { proteinas: input.proteinas } : {}),
      ...(input.carbos !== undefined ? { carbos: input.carbos } : {}),
      ...(input.grasas !== undefined ? { grasas: input.grasas } : {}),
      ...(ingredientesUpdate ? { ingredientes: ingredientesUpdate } : {}),
    },
    include: {
      ingredientes: { include: { producto: true } },
    },
  });
}

export async function eliminarReceta(id: string): Promise<void> {
  const hogar = await obtenerHogarActual();
  const actual = await obtenerRecetaPorId(id);
  if (actual.hogarId !== hogar.id) {
    throw new AppError(
      403,
      'No tienes permiso para eliminar esta receta.',
    );
  }
  await prisma.receta.delete({ where: { id } });
}

/**
 * Motor mecánico y 100% determinista de evaluación de una receta contra
 * el inventario comestible del hogar (soporta densidad, aliases, plurales,
 * sinónimos venezolanos y fuzzy matching).
 */
export function evaluarRecetaContraInventario(
  receta: Receta & { ingredientes: RecetaIngrediente[] },
  productosComestibles: Producto[],
  personas: number,
): SugerenciaReceta {
  const factorEscala = personas / receta.porcionesBase;

  const detalleIngredientes: DetalleIngredienteEvaluado[] =
    receta.ingredientes.map((ing) => {
      const cantidadRequerida = redondear(
        ing.cantidadRequerida * factorEscala,
        3,
      );
      const sustitutosSugeridos = sugerirSustitutosDeterministas(
        ing.nombreIngrediente,
        ing.sustitutos,
      );

      const match = buscarMejorProductoParaIngrediente(
        {
          productoId: ing.productoId,
          nombreIngrediente: ing.nombreIngrediente,
        },
        productosComestibles,
      );

      if (!match) {
        return {
          ingredienteId: ing.id,
          productoId: ing.productoId,
          nombreIngrediente: ing.nombreIngrediente,
          nombreProducto: null,
          cantidadRequerida,
          cantidadDisponible: 0,
          cantidadFaltante: cantidadRequerida,
          unidad: ing.unidad,
          unidadCompatible: true,
          disponible: false,
          tipoCoincidencia: null,
          sustitutosSugeridos,
        };
      }

      const { producto, tipo } = match;
      const convertido = convertirCantidad(
        producto.cantidadActual,
        producto.unidad,
        ing.unidad,
        producto.densidad,
      );

      if (convertido === null) {
        return {
          ingredienteId: ing.id,
          productoId: producto.id,
          nombreIngrediente: ing.nombreIngrediente,
          nombreProducto: producto.nombre,
          cantidadRequerida,
          cantidadDisponible: 0,
          cantidadFaltante: cantidadRequerida,
          unidad: ing.unidad,
          unidadCompatible: false,
          disponible: false,
          tipoCoincidencia: tipo,
          sustitutosSugeridos,
        };
      }

      const cantidadDisponible = redondear(convertido, 3);
      const cantidadFaltante = redondear(
        Math.max(0, cantidadRequerida - cantidadDisponible),
        3,
      );

      return {
        ingredienteId: ing.id,
        productoId: producto.id,
        nombreIngrediente: ing.nombreIngrediente,
        nombreProducto: producto.nombre,
        cantidadRequerida,
        cantidadDisponible,
        cantidadFaltante,
        unidad: ing.unidad,
        unidadCompatible: true,
        disponible: cantidadFaltante <= 0,
        tipoCoincidencia: tipo,
        sustitutosSugeridos,
      };
    });

  const totalIngredientes = detalleIngredientes.length;
  const ingredientesFaltantes = detalleIngredientes.filter((d) => !d.disponible);
  const ingredientesFaltantesCount = ingredientesFaltantes.length;
  const ingredientesDisponibles = totalIngredientes - ingredientesFaltantesCount;
  const porcentajeDisponibilidad =
    totalIngredientes > 0
      ? Math.round((ingredientesDisponibles / totalIngredientes) * 100)
      : 100;

  let estado: EstadoDisponibilidadReceta;
  if (ingredientesFaltantesCount === 0) {
    estado = 'LISTA_PARA_COCINAR';
  } else if (ingredientesFaltantesCount <= 2) {
    estado = 'CASI_LISTA';
  } else {
    estado = 'FALTAN_INGREDIENTES';
  }

  return {
    receta: {
      ...receta,
      imagenUrl: resolverImagenReceta(receta),
    },
    personasSolicitadas: personas,
    factorEscala: redondear(factorEscala, 3),
    estado,
    porcentajeDisponibilidad,
    totalIngredientes,
    ingredientesDisponibles,
    ingredientesFaltantesCount,
    ingredientesFaltantes,
    detalleIngredientes,
  };
}

export async function obtenerSugerenciasRecetas(personasParam?: number) {
  const hogar = await obtenerHogarActual();
  const personas = personasParam ?? hogar.cantidadPersonasBase;

  if (!Number.isInteger(personas) || personas < 1) {
    throw new AppError(
      400,
      'El parámetro personas debe ser un entero mayor o igual a 1.',
    );
  }

  const [productosComestibles, recetas] = await Promise.all([
    prisma.producto.findMany({
      where: {
        hogarId: hogar.id,
        esComestible: true,
      },
    }),
    prisma.receta.findMany({
      where: {
        OR: [{ hogarId: hogar.id }, { hogarId: null }],
      },
      include: {
        ingredientes: true,
      },
    }),
  ]);

  const sugerencias = recetas
    .map((receta) =>
      evaluarRecetaContraInventario(receta, productosComestibles, personas),
    )
    .sort((a, b) => {
      if (PRIORIDAD_ESTADO[a.estado] !== PRIORIDAD_ESTADO[b.estado]) {
        return PRIORIDAD_ESTADO[a.estado] - PRIORIDAD_ESTADO[b.estado];
      }
      if (b.porcentajeDisponibilidad !== a.porcentajeDisponibilidad) {
        return b.porcentajeDisponibilidad - a.porcentajeDisponibilidad;
      }
      if (a.ingredientesFaltantesCount !== b.ingredientesFaltantesCount) {
        return a.ingredientesFaltantesCount - b.ingredientesFaltantesCount;
      }
      return a.receta.nombre.localeCompare(b.receta.nombre);
    });

  return {
    personas,
    hogarPersonasBase: hogar.cantidadPersonasBase,
    totalRecetas: sugerencias.length,
    resumen: {
      listasParaCocinar: sugerencias.filter(
        (s) => s.estado === 'LISTA_PARA_COCINAR',
      ).length,
      casiListas: sugerencias.filter((s) => s.estado === 'CASI_LISTA').length,
      faltanIngredientes: sugerencias.filter(
        (s) => s.estado === 'FALTAN_INGREDIENTES',
      ).length,
    },
    sugerencias,
  };
}

export async function cocinarReceta(
  recetaId: string,
  personasParam?: number,
  reportadoPorId?: string | null,
) {
  const hogar = await obtenerHogarActual();
  const personas = personasParam ?? hogar.cantidadPersonasBase;

  if (!Number.isInteger(personas) || personas < 1) {
    throw new AppError(
      400,
      'La cantidad de personas debe ser un entero mayor o igual a 1.',
    );
  }

  return prisma.$transaction(async (tx) => {
    const receta = await tx.receta.findFirst({
      where: {
        id: recetaId,
        OR: [{ hogarId: hogar.id }, { hogarId: null }],
      },
      include: { ingredientes: true },
    });

    if (!receta) {
      throw new AppError(404, 'Receta no encontrada.');
    }

    let productosComestibles = await tx.producto.findMany({
      where: { hogarId: hogar.id, esComestible: true },
    });

    const factorEscala = personas / receta.porcionesBase;
    const descuentos: Array<{
      productoId: string;
      nombre: string;
      cantidadDescontada: number;
      unidadProducto: UnidadMedida;
      stockAnterior: number;
      stockNuevo: number;
    }> = [];
    const alertasListaCompra: ListaCompraItem[] = [];
    const ingredientesNoDescontados: Array<{
      nombreIngrediente: string;
      motivo: string;
    }> = [];

    for (const ing of receta.ingredientes) {
      const match = buscarMejorProductoParaIngrediente(
        {
          productoId: ing.productoId,
          nombreIngrediente: ing.nombreIngrediente,
        },
        productosComestibles,
      );

      if (!match) {
        ingredientesNoDescontados.push({
          nombreIngrediente: ing.nombreIngrediente,
          motivo: 'Producto no encontrado en el inventario comestible.',
        });
        continue;
      }

      const { producto } = match;
      const cantidadRequeridaEnUnidadIngrediente =
        ing.cantidadRequerida * factorEscala;
      const cantidadADescontar = convertirCantidad(
        cantidadRequeridaEnUnidadIngrediente,
        ing.unidad,
        producto.unidad,
        producto.densidad,
      );

      if (cantidadADescontar === null) {
        ingredientesNoDescontados.push({
          nombreIngrediente: ing.nombreIngrediente,
          motivo: `Unidades incompatibles (${ing.unidad} vs ${producto.unidad}).`,
        });
        continue;
      }

      const stockAnterior = producto.cantidadActual;
      const stockNuevo = redondear(
        Math.max(0, stockAnterior - cantidadADescontar),
        3,
      );

      const actualizado = await tx.producto.update({
        where: { id: producto.id },
        data: { cantidadActual: stockNuevo },
      });

      productosComestibles = productosComestibles.map((p) =>
        p.id === actualizado.id ? actualizado : p,
      );

      descuentos.push({
        productoId: actualizado.id,
        nombre: actualizado.nombre,
        cantidadDescontada: redondear(cantidadADescontar, 3),
        unidadProducto: actualizado.unidad,
        stockAnterior,
        stockNuevo,
      });

      const alerta = await verificarYAgregarStockBajo(
        tx,
        actualizado,
        reportadoPorId,
      );
      if (alerta) {
        alertasListaCompra.push(alerta);
      }
    }

    return {
      recetaId: receta.id,
      recetaNombre: receta.nombre,
      personas,
      descuentos,
      alertasListaCompra,
      ingredientesNoDescontados,
    };
  });
}
