import { prisma } from '../lib/prisma';
import {
  coincideConRestriccion,
  normalizarTextoBusqueda,
  sugerirSustitutosDeterministas,
} from '../utils/matching';
import { convertirCantidad, redondear } from '../utils/units';
import { obtenerFamiliaActual } from './familia.service';
import { obtenerGastosMes } from './gastos.service';
import { obtenerHogarActual } from './hogar.service';
import { obtenerListaCompras } from './listaCompras.service';
import { evaluarRecetaContraInventario } from './recetas.service';

export interface CompraEstrategica {
  ingrediente: string;
  productoId: string | null;
  cantidadTotalSugerida: number;
  unidad: string;
  costoEstimadoUSD: number;
  recetasQueDesbloquea: string[];
}

export interface AlertaRestriccionFamiliar {
  recetaId: string;
  recetaNombre: string;
  ingrediente: string;
  miembroNombre: string;
  miembroEmoji: string;
  tipo: 'ALERGIA' | 'NO_LE_GUSTA';
  sustitutosSugeridos: string[];
}

export async function obtenerDiagnosticoAgente(personasParam?: number) {
  const [hogar, familia, listaCompras, gastosMes, productos, recetas] =
    await Promise.all([
      obtenerHogarActual(),
      obtenerFamiliaActual(),
      obtenerListaCompras(),
      obtenerGastosMes(),
      prisma.producto.findMany({ orderBy: { nombre: 'asc' } }),
      prisma.receta.findMany({ include: { ingredientes: true } }),
    ]);

  const productosDelHogar = productos.filter((p) => p.hogarId === hogar.id);
  const productosComestibles = productosDelHogar.filter((p) => p.esComestible);
  const personas = personasParam ?? hogar.cantidadPersonasBase;

  const evaluaciones = recetas.map((r) =>
    evaluarRecetaContraInventario(r, productosComestibles, personas),
  );

  const listasAhora = evaluaciones.filter(
    (e) => e.estado === 'LISTA_PARA_COCINAR',
  );
  const casiListas = evaluaciones.filter((e) => e.estado === 'CASI_LISTA');

  // 1. Compras estratégicas: ¿qué 1 ingrediente faltante desbloquea más recetas?
  const mapaDesbloqueo = new Map<
    string,
    {
      ingrediente: string;
      productoId: string | null;
      cantidadMax: number;
      unidad: string;
      costoEstimadoUSD: number;
      recetas: Set<string>;
    }
  >();

  for (const ev of casiListas) {
    if (ev.ingredientesFaltantesCount === 1) {
      const falt = ev.ingredientesFaltantes[0];
      const clave =
        falt.productoId ?? normalizarTextoBusqueda(falt.nombreIngrediente);
      const prod = falt.productoId
        ? productosComestibles.find((p) => p.id === falt.productoId)
        : undefined;

      let costo = 0;
      let cantEnUnidadProd = falt.cantidadFaltante;
      let unidadFinal: string = falt.unidad;

      if (prod) {
        const conv = convertirCantidad(
          falt.cantidadFaltante,
          falt.unidad,
          prod.unidad,
          prod.densidad,
        );
        if (conv !== null) {
          cantEnUnidadProd = conv;
          unidadFinal = prod.unidad;
        }
        costo = redondear(cantEnUnidadProd * prod.ultimoPrecioUnitario, 2);
      }

      const actual = mapaDesbloqueo.get(clave);
      if (!actual) {
        mapaDesbloqueo.set(clave, {
          ingrediente: falt.nombreProducto ?? falt.nombreIngrediente,
          productoId: falt.productoId,
          cantidadMax: redondear(cantEnUnidadProd, 3),
          unidad: unidadFinal,
          costoEstimadoUSD: costo,
          recetas: new Set([ev.receta.nombre]),
        });
      } else {
        actual.cantidadMax = redondear(
          Math.max(actual.cantidadMax, cantEnUnidadProd),
          3,
        );
        actual.costoEstimadoUSD = redondear(
          Math.max(actual.costoEstimadoUSD, costo),
          2,
        );
        actual.recetas.add(ev.receta.nombre);
      }
    }
  }

  const comprasEstrategicas: CompraEstrategica[] = Array.from(
    mapaDesbloqueo.values(),
  )
    .map((item) => ({
      ingrediente: item.ingrediente,
      productoId: item.productoId,
      cantidadTotalSugerida: item.cantidadMax,
      unidad: item.unidad,
      costoEstimadoUSD: item.costoEstimadoUSD,
      recetasQueDesbloquea: Array.from(item.recetas),
    }))
    .sort(
      (a, b) => b.recetasQueDesbloquea.length - a.recetasQueDesbloquea.length,
    );

  // 2. Cruce de alergias y disgustos de toda la familia
  const alertasFamiliares: AlertaRestriccionFamiliar[] = [];
  for (const receta of recetas) {
    for (const ing of receta.ingredientes) {
      for (const miembro of familia.miembros) {
        for (const alergia of miembro.alergias) {
          if (coincideConRestriccion(ing.nombreIngrediente, alergia)) {
            alertasFamiliares.push({
              recetaId: receta.id,
              recetaNombre: receta.nombre,
              ingrediente: ing.nombreIngrediente,
              miembroNombre: miembro.nombre,
              miembroEmoji: miembro.avatarEmoji,
              tipo: 'ALERGIA',
              sustitutosSugeridos: sugerirSustitutosDeterministas(
                ing.nombreIngrediente,
                ing.sustitutos,
              ),
            });
          }
        }
        for (const disgusto of miembro.noLeGusta) {
          if (coincideConRestriccion(ing.nombreIngrediente, disgusto)) {
            alertasFamiliares.push({
              recetaId: receta.id,
              recetaNombre: receta.nombre,
              ingrediente: ing.nombreIngrediente,
              miembroNombre: miembro.nombre,
              miembroEmoji: miembro.avatarEmoji,
              tipo: 'NO_LE_GUSTA',
              sustitutosSugeridos: sugerirSustitutosDeterministas(
                ing.nombreIngrediente,
                ing.sustitutos,
              ),
            });
          }
        }
      }
    }
  }

  // 3. Alertas de inventario críticas (agotados, stock bajo, mascotas)
  const stockCritico = productosDelHogar.filter(
    (p) => p.cantidadActual < p.stockMinimo || p.estadoRapido === 'BAJO',
  );

  return {
    personas,
    resumenInventario: {
      totalProductos: productosDelHogar.length,
      comestibles: productosComestibles.length,
      enAlerta: stockCritico.length,
      itemsEnListaCompras: listaCompras.totalItems,
      presupuestoPendienteUSD: listaCompras.presupuestoEstimadoTotal,
    },
    recetasListas: listasAhora.map((l) => ({
      id: l.receta.id,
      nombre: l.receta.nombre,
      dificultad: l.receta.dificultad,
      porcionesSolicitadas: l.personasSolicitadas,
    })),
    comprasEstrategicas,
    alertasFamiliares,
    gastosResumen: {
      totalMesUSD: gastosMes.totalMes,
      totalMesLocal: gastosMes.totalMesMonedaLocal,
      gastosPorMiembro: gastosMes.gastosPorMiembro,
    },
  };
}

export interface RespuestaChatAgente {
  respuesta: string;
  tarjetas?: Array<{
    titulo: string;
    subtitulo: string;
    etiqueta?: string;
    rutaDestino?: string;
  }>;
  sugerenciasPregunta: string[];
}

export async function responderConsultaAgente(input: {
  mensaje: string;
  personas?: number;
  miembroId?: string;
}): Promise<RespuestaChatAgente> {
  const pregunta = normalizarTextoBusqueda(input.mensaje || '');
  const diag = await obtenerDiagnosticoAgente(input.personas);
  const hogar = await obtenerHogarActual();

  const sugerenciasBase = [
    '¿Qué puedo cocinar hoy con lo que tengo?',
    '¿Qué compra pequeña me desbloquea más recetas?',
    '¿Qué falta en la despensa ahora mismo?',
    '¿Hay alertas de alergias en la familia?',
    '¿Cuánto ha gastado cada familiar este mes?',
  ];

  // Intención 1: Alergias / sustitutos / familia
  if (
    pregunta.includes('alergia') ||
    pregunta.includes('alergico') ||
    pregunta.includes('sustituto') ||
    pregunta.includes('gusta') ||
    pregunta.includes('reemplaz')
  ) {
    if (diag.alertasFamiliares.length === 0) {
      return {
        respuesta:
          'Revisé todas las recetas contra los perfiles de tu familia y no detecté conflictos de alergias ni ingredientes rechazados. Puedes registrar alergias o disgustos de cada familiar en Configuración.',
        tarjetas: [
          {
            titulo: 'Configurar alergias familiares',
            subtitulo: 'Agrega restricciones por cada miembro del hogar',
            rutaDestino: '/configuracion',
          },
        ],
        sugerenciasPregunta: sugerenciasBase,
      };
    }

    return {
      respuesta: `Detecté ${diag.alertasFamiliares.length} aviso(s) entre tu recetario y los perfiles familiares:`,
      tarjetas: diag.alertasFamiliares.slice(0, 4).map((a) => ({
        titulo: `${a.miembroEmoji} ${a.miembroNombre} · ${a.recetaNombre}`,
        subtitulo:
          a.sustitutosSugeridos.length > 0
            ? `${a.tipo === 'ALERGIA' ? 'Alergia' : 'No le gusta'} "${a.ingrediente}". Sustituye por: ${a.sustitutosSugeridos.slice(0, 2).join(' o ')}.`
            : `${a.tipo === 'ALERGIA' ? 'Alergia' : 'No le gusta'} "${a.ingrediente}".`,
        etiqueta: a.tipo === 'ALERGIA' ? 'Alergia' : 'Preferencia',
        rutaDestino: '/recetas',
      })),
      sugerenciasPregunta: sugerenciasBase,
    };
  }

  // Intención 2: Gastos / quién gastó / presupuesto
  if (
    pregunta.includes('gasto') ||
    pregunta.includes('gastado') ||
    pregunta.includes('dinero') ||
    pregunta.includes('presupuesto') ||
    pregunta.includes('quien')
  ) {
    const porMiembro = diag.gastosResumen.gastosPorMiembro;
    const tarjetas = porMiembro.map((m) => ({
      titulo: `${m.avatarEmoji} ${m.nombre}`,
      subtitulo: `${m.cantidadCompras} compra(s) este mes`,
      etiqueta: `$${m.totalUSD.toFixed(2)}`,
      rutaDestino: '/gastos',
    }));

    return {
      respuesta: `Este mes el hogar lleva $${diag.gastosResumen.totalMesUSD.toFixed(2)} USD${
        hogar.tasaCambioReferencia > 1
          ? ` (≈ Bs ${diag.gastosResumen.totalMesLocal.toFixed(2)})`
          : ''
      }. Además tienes $${diag.resumenInventario.presupuestoPendienteUSD.toFixed(2)} estimados en la hoja única de cosas que faltan.`,
      tarjetas,
      sugerenciasPregunta: sugerenciasBase,
    };
  }

  // Intención 3: Compras estratégicas / desbloquear recetas
  if (
    pregunta.includes('desbloque') ||
    pregunta.includes('compra') ||
    pregunta.includes('falta') ||
    pregunta.includes('acab') ||
    pregunta.includes('despensa')
  ) {
    const lista = await obtenerListaCompras();
    const todos = [
      ...lista.categorias.ALIMENTOS,
      ...lista.categorias.ASEO_LIMPIEZA,
      ...lista.categorias.MASCOTAS,
    ];

    const tarjetas = [
      ...diag.comprasEstrategicas.slice(0, 2).map((c) => ({
        titulo: `Compra clave: ${c.ingrediente}`,
        subtitulo: `Con ${c.cantidadTotalSugerida} ${c.unidad.toLowerCase()} (~$${c.costoEstimadoUSD.toFixed(2)}) desbloqueas: ${c.recetasQueDesbloquea.join(', ')}`,
        etiqueta: `+${c.recetasQueDesbloquea.length} receta(s)`,
        rutaDestino: '/compras',
      })),
      ...todos.slice(0, 3).map((item) => ({
        titulo: `Falta: ${item.producto.nombre}`,
        subtitulo: `Pedir ${item.cantidadAComprar} ${item.producto.unidad.toLowerCase()}${
          item.reportadoPor ? ` · Reportado por ${item.reportadoPor.nombre}` : ''
        }`,
        etiqueta: `$${item.subtotalEstimado.toFixed(2)}`,
        rutaDestino: '/compras',
      })),
    ];

    return {
      respuesta:
        todos.length > 0 || diag.comprasEstrategicas.length > 0
          ? `Tienes ${todos.length} producto(s) en la hoja compartida de compras ($${lista.presupuestoEstimadoTotal.toFixed(2)} USD) y ${diag.comprasEstrategicas.length} compra(s) estratégica(s) para cocinar más platos:`
          : '¡Tu despensa está al día y la hoja de compras está vacía!',
      tarjetas,
      sugerenciasPregunta: sugerenciasBase,
    };
  }

  // Por defecto / Intención 4: ¿Qué cocinar hoy?
  if (diag.recetasListas.length > 0) {
    return {
      respuesta: `Analicé tus ${diag.resumenInventario.comestibles} ingredientes comestibles (con conversión exacta de unidades y densidad) para ${diag.personas} ${
        diag.personas === 1 ? 'persona' : 'personas'
      }: tienes ${diag.recetasListas.length} receta(s) 100% listas para cocinar ahora mismo.`,
      tarjetas: [
        ...diag.recetasListas.slice(0, 3).map((r) => ({
          titulo: r.nombre,
          subtitulo: `Dificultad ${r.dificultad.toLowerCase()} · Todo disponible en casa`,
          etiqueta: '100% lista',
          rutaDestino: '/recetas',
        })),
        ...diag.comprasEstrategicas.slice(0, 1).map((c) => ({
          titulo: `💡 Si compras ${c.ingrediente}`,
          subtitulo: `Desbloqueas también: ${c.recetasQueDesbloquea.join(', ')}`,
          etiqueta: `~$${c.costoEstimadoUSD.toFixed(2)}`,
          rutaDestino: '/compras',
        })),
      ],
      sugerenciasPregunta: sugerenciasBase,
    };
  }

  return {
    respuesta: `Para ${diag.personas} ${
      diag.personas === 1 ? 'persona' : 'personas'
    } no tienes una receta al 100% todavía, pero revisé qué ingrediente te rinde más comprar hoy:`,
    tarjetas: diag.comprasEstrategicas.slice(0, 3).map((c) => ({
      titulo: `Comprar ${c.ingrediente}`,
      subtitulo: `Desbloquea: ${c.recetasQueDesbloquea.join(', ')}`,
      etiqueta: `~$${c.costoEstimadoUSD.toFixed(2)}`,
      rutaDestino: '/compras',
    })),
    sugerenciasPregunta: sugerenciasBase,
  };
}
