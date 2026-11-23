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
}

export interface CrearRecetaInput {
  nombre: string;
  descripcion: string;
  dificultad: DificultadReceta;
  epoca: EpocaReceta;
  porcionesBase: number;
  pasos: string[];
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

  return prisma.receta.findMany({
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
}

export async function obtenerRecetaPorId(id: string) {
  const receta = await prisma.receta.findUnique({
    where: { id },
    include: {
      ingredientes: {
        include: { producto: true },
      },
    },
  });

  if (!receta) {
    throw new AppError(404, 'Receta no encontrada.');
  }
  return receta;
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
  const porNombre = new Map<string, Producto>(
    productosComestibles.map((p) => [normalizarNombre(p.nombre), p]),
  );

  return prisma.receta.create({
    data: {
      hogarId: hogar.id,
      nombre: input.nombre.trim(),
      descripcion: input.descripcion.trim(),
      dificultad: input.dificultad,
      epoca: input.epoca,
      porcionesBase: input.porcionesBase,
      pasos: input.pasos.map((p) => p.trim()).filter(Boolean),
      caloriasPorPorcion: input.caloriasPorPorcion ?? null,
      proteinas: input.proteinas ?? null,
      carbos: input.carbos ?? null,
      grasas: input.grasas ?? null,
      ingredientes: {
        create: input.ingredientes.map((ing) => {
          const normalizado = normalizarNombre(ing.nombreIngrediente);
          const productoVinculado = ing.productoId
            ? ing.productoId
            : (porNombre.get(normalizado)?.id ?? null);
          return {
            productoId: productoVinculado,
            nombreIngrediente: normalizado,
            cantidadRequerida: redondear(ing.cantidadRequerida, 3),
            unidad: ing.unidad,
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
  const actual = await obtenerRecetaPorId(id);

  if (input.dificultad && !Object.values(DificultadReceta).includes(input.dificultad)) {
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
        }>;
      }
    | undefined;

  if (input.ingredientes !== undefined) {
    validarIngredientes(input.ingredientes);
    const hogar = await obtenerHogarActual();
    const productosComestibles = await prisma.producto.findMany({
      where: { hogarId: hogar.id, esComestible: true },
    });
    const porNombre = new Map<string, Producto>(
      productosComestibles.map((p) => [normalizarNombre(p.nombre), p]),
    );

    ingredientesUpdate = {
      deleteMany: {},
      create: input.ingredientes.map((ing) => {
        const normalizado = normalizarNombre(ing.nombreIngrediente);
        const productoVinculado = ing.productoId
          ? ing.productoId
          : (porNombre.get(normalizado)?.id ?? null);
        return {
          productoId: productoVinculado,
          nombreIngrediente: normalizado,
          cantidadRequerida: redondear(ing.cantidadRequerida, 3),
          unidad: ing.unidad,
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
  await obtenerRecetaPorId(id);
  await prisma.receta.delete({ where: { id } });
}

/**
 * Motor mecánico y 100% determinista de evaluación de una receta contra
 * el inventario comestible del hogar.
 */
export function evaluarRecetaContraInventario(
  receta: Receta & { ingredientes: RecetaIngrediente[] },
  productosComestibles: Producto[],
  personas: number,
): SugerenciaReceta {
  const porId = new Map<string, Producto>(
    productosComestibles.map((p) => [p.id, p]),
  );
  const porNombre = new Map<string, Producto>(
    productosComestibles.map((p) => [normalizarNombre(p.nombre), p]),
  );

  const factorEscala = personas / receta.porcionesBase;

  const detalleIngredientes: DetalleIngredienteEvaluado[] =
    receta.ingredientes.map((ing) => {
      const cantidadRequerida = redondear(ing.cantidadRequerida * factorEscala, 3);

      const producto =
        (ing.productoId ? porId.get(ing.productoId) : undefined) ??
        porNombre.get(normalizarNombre(ing.nombreIngrediente));

      if (!producto) {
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
        };
      }

      const convertido = convertirCantidad(
        producto.cantidadActual,
        producto.unidad,
        ing.unidad,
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
    receta,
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
    throw new AppError(400, 'El parámetro personas debe ser un entero mayor o igual a 1.');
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
      listasParaCocinar: sugerencias.filter((s) => s.estado === 'LISTA_PARA_COCINAR')
        .length,
      casiListas: sugerencias.filter((s) => s.estado === 'CASI_LISTA').length,
      faltanIngredientes: sugerencias.filter(
        (s) => s.estado === 'FALTAN_INGREDIENTES',
      ).length,
    },
    sugerencias,
  };
}

export async function cocinarReceta(recetaId: string, personasParam?: number) {
  const hogar = await obtenerHogarActual();
  const personas = personasParam ?? hogar.cantidadPersonasBase;

  if (!Number.isInteger(personas) || personas < 1) {
    throw new AppError(400, 'La cantidad de personas debe ser un entero mayor o igual a 1.');
  }

  return prisma.$transaction(async (tx) => {
    const receta = await tx.receta.findUnique({
      where: { id: recetaId },
      include: { ingredientes: true },
    });

    if (!receta) {
      throw new AppError(404, 'Receta no encontrada.');
    }

    const productosComestibles = await tx.producto.findMany({
      where: { hogarId: hogar.id, esComestible: true },
    });

    const porId = new Map<string, Producto>(
      productosComestibles.map((p) => [p.id, p]),
    );
    const porNombre = new Map<string, Producto>(
      productosComestibles.map((p) => [normalizarNombre(p.nombre), p]),
    );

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
      const producto =
        (ing.productoId ? porId.get(ing.productoId) : undefined) ??
        porNombre.get(normalizarNombre(ing.nombreIngrediente));

      if (!producto) {
        ingredientesNoDescontados.push({
          nombreIngrediente: ing.nombreIngrediente,
          motivo: 'Producto no encontrado en el inventario comestible.',
        });
        continue;
      }

      const cantidadRequeridaEnUnidadIngrediente =
        ing.cantidadRequerida * factorEscala;
      const cantidadADescontar = convertirCantidad(
        cantidadRequeridaEnUnidadIngrediente,
        ing.unidad,
        producto.unidad,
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

      // Mantener sincronizado el mapa por si la receta repite el mismo producto
      porId.set(actualizado.id, actualizado);
      porNombre.set(normalizarNombre(actualizado.nombre), actualizado);

      descuentos.push({
        productoId: actualizado.id,
        nombre: actualizado.nombre,
        cantidadDescontada: redondear(cantidadADescontar, 3),
        unidadProducto: actualizado.unidad,
        stockAnterior,
        stockNuevo,
      });

      const alerta = await verificarYAgregarStockBajo(tx, actualizado);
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
