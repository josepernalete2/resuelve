import {
  ArrowRight,
  Check,
  Clock,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EVENTO_DESPENSA_ACTUALIZADA,
  abrirAgenteResuelve,
} from '../components/AgenteDrawer';
import RecetaDetalleModal from '../components/RecetaDetalleModal';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import { obtenerFotoReceta, obtenerSvgRespaldo } from '../utils/visual';
import type {
  CategoriaProducto,
  DificultadReceta,
  Producto,
  SugerenciaReceta,
} from '../types/api';

function obtenerSaludoCercano(): { saludo: string; subtono: string } {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 12) {
    return {
      saludo: 'Buenos días',
      subtono: '¿Qué preparamos rico para empezar el día?',
    };
  }
  if (hora >= 12 && hora < 18) {
    return {
      saludo: 'Buenas tardes',
      subtono: 'Veamos qué hay en casa para comer delicioso hoy.',
    };
  }
  return {
    saludo: 'Buenas noches',
    subtono: 'Algo calentito y sencillo para cerrar el día en casa.',
  };
}

/**
 * Fotografía culinaria cálida asignada de forma determinista según el plato.
 */
function obtenerVisualReceta(nombre: string): {
  imagenUrl: string;
  emoji: string;
} {
  const n = nombre.toLowerCase();
  if (n.includes('arepa') && n.includes('perico')) {
    return {
      imagenUrl:
        'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=900&q=80',
      emoji: '🫓',
    };
  }
  if (n.includes('arepa')) {
    return {
      imagenUrl:
        'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=900&q=80',
      emoji: '🫓',
    };
  }
  if (n.includes('pasta') || n.includes('espagueti')) {
    return {
      imagenUrl:
        'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=900&q=80',
      emoji: '🍝',
    };
  }
  if (n.includes('pollo')) {
    return {
      imagenUrl:
        'https://images.unsplash.com/photo-1604908554025-e477d54e85e0?auto=format&fit=crop&w=900&q=80',
      emoji: '🍲',
    };
  }
  if (n.includes('arroz') || n.includes('carne')) {
    return {
      imagenUrl:
        'https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=900&q=80',
      emoji: '🍛',
    };
  }
  return {
    imagenUrl:
      'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=80',
    emoji: '🥘',
  };
}

function estimarMinutosPreparacion(
  dificultad: DificultadReceta,
  cantidadPasos: number,
): number {
  const base =
    dificultad === 'BASICA' ? 15 : dificultad === 'INTERMEDIA' ? 30 : 50;
  return base + Math.min(20, Math.max(0, cantidadPasos - 3) * 5);
}

const EMOJI_CATEGORIA: Record<CategoriaProducto, string> = {
  ALIMENTOS: '🥩',
  ASEO_LIMPIEZA: '🫧',
  MASCOTAS: '🐶',
};

const ANTOJOS_RAPIDOS = [
  { label: '🍳 Algo rápido', pregunta: '¿Qué puedo cocinar hoy con lo que tengo?' },
  {
    label: '🛒 Comprar 1 cosa y resolver',
    pregunta: '¿Qué compra pequeña me desbloquea más recetas?',
  },
  { label: '👨‍👩‍👧‍👦 Cuidando alergias', pregunta: '¿Hay alertas de alergias en la familia?' },
];

export default function DashboardPage() {
  const { hogar, miembroActivo } = useHogar();

  const [productos, setProductos] = useState<Producto[]>([]);
  const [sugerencias, setSugerencias] = useState<SugerenciaReceta[]>([]);
  const [enListaIds, setEnListaIds] = useState<Set<string>>(new Set());
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [imagenesFallidas, setImagenesFallidas] = useState<
    Record<string, boolean>
  >({});
  const [recetaAbiertaId, setRecetaAbiertaId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargarInicio = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [productosData, recetasData, listaData] = await Promise.all([
        api.getProductos(),
        api.getSugerenciasRecetas(hogar?.cantidadPersonasBase),
        api.getListaCompras(),
      ]);

      setProductos(productosData);
      setSugerencias(recetasData.sugerencias.slice(0, 3));

      const idsPendientes = new Set<string>([
        ...listaData.categorias.ALIMENTOS.map((i) => i.productoId),
        ...listaData.categorias.ASEO_LIMPIEZA.map((i) => i.productoId),
        ...listaData.categorias.MASCOTAS.map((i) => i.productoId),
      ]);
      setEnListaIds(idsPendientes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos cargar tu cocina en este momento.',
      );
    } finally {
      setLoading(false);
    }
  }, [hogar?.cantidadPersonasBase]);

  useEffect(() => {
    void cargarInicio();
    const refrescar = () => void cargarInicio();
    window.addEventListener(EVENTO_DESPENSA_ACTUALIZADA, refrescar);
    return () =>
      window.removeEventListener(EVENTO_DESPENSA_ACTUALIZADA, refrescar);
  }, [cargarInicio]);

  // Máximo 4 ítems críticos (agotados primero, luego los que quedan poco)
  const porAcabarse = useMemo(() => {
    return productos
      .filter((p) => {
        if (p.categoria === 'ASEO_LIMPIEZA' && hogar && !hogar.activarAseo) {
          return false;
        }
        if (p.categoria === 'MASCOTAS' && hogar && !hogar.activarMascotas) {
          return false;
        }
        return p.cantidadActual < p.stockMinimo || p.estadoRapido === 'BAJO';
      })
      .sort((a, b) => {
        if (a.cantidadActual <= 0 && b.cantidadActual > 0) return -1;
        if (b.cantidadActual <= 0 && a.cantidadActual > 0) return 1;
        return a.nombre.localeCompare(b.nombre);
      })
      .slice(0, 4);
  }, [productos, hogar]);

  const recetaAbierta = useMemo(
    () => sugerencias.find((s) => s.receta.id === recetaAbiertaId) ?? null,
    [sugerencias, recetaAbiertaId],
  );

  async function enviarAComprasUnToque(producto: Producto) {
    if (enListaIds.has(producto.id) || enviandoId === producto.id) return;
    const faltante = producto.stockMinimo - producto.cantidadActual;
    const cantidadSugerida =
      faltante > 0 ? Number(faltante.toFixed(2)) : Math.max(1, producto.stockMinimo);

    try {
      setEnviandoId(producto.id);
      await api.agregarItemLista({
        productoId: producto.id,
        cantidadAComprar: cantidadSugerida,
        precioEstimadoUnitario: producto.ultimoPrecioUnitario,
        origen: 'STOCK_BAJO',
        reportadoPorId: miembroActivo?.id ?? null,
      });
      setEnListaIds((prev) => new Set(prev).add(producto.id));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos anotar el producto en Compras.',
      );
    } finally {
      setEnviandoId(null);
    }
  }

  const { saludo, subtono } = obtenerSaludoCercano();
  const nombreCercano = miembroActivo?.nombre ?? hogar?.nombre ?? 'familia';

  return (
    <div className="space-y-8">
      {/* =========================================================
          BLOQUE 1: SALUDO CÁLIDO + ACCESO RÁPIDO AL AYUDANTE
         ========================================================= */}
      <section className="space-y-4">
        <div>
          <h1 className="text-2xl sm:text-4xl font-semibold text-ink tracking-tight">
            {saludo}, <span className="italic text-sage">{nombreCercano}</span>
          </h1>
          <p className="text-sm sm:text-base text-muted mt-1">{subtono}</p>
        </div>

        {/* Input visual tipo "¿De qué tienes antojo hoy?" */}
        <motion.button
          whileTap={{ scale: 0.99 }}
          type="button"
          onClick={() => abrirAgenteResuelve()}
          className="w-full text-left group bg-surface hover:bg-surface-solid rounded-3xl border border-line hover:border-sage/50 p-3.5 sm:p-4 shadow-xs transition-all flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-terra-soft text-terra flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5" />
            </span>
            <span className="text-sm sm:text-base text-muted group-hover:text-ink transition-colors truncate">
              ¿De qué tienes antojo hoy?
            </span>
          </div>
          <span className="px-3.5 py-2 rounded-2xl bg-sage-soft text-sage text-xs font-semibold shrink-0">
            Preguntar
          </span>
        </motion.button>

        {/* Sugerencias conversacionales suaves */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {ANTOJOS_RAPIDOS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => abrirAgenteResuelve(item.pregunta)}
              className="px-3.5 py-1.5 rounded-full bg-surface border border-line hover:border-sage/50 text-xs font-medium text-muted hover:text-ink whitespace-nowrap transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void cargarInicio()}
            className="text-xs font-semibold underline shrink-0"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* =========================================================
          BLOQUE 2: "¿QUÉ COCINAMOS HOY?" (2-3 RECETAS CON FOTO GRANDE)
         ========================================================= */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-ink">
              ¿Qué cocinamos hoy?
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Platos pensados con lo que ya tienes en la despensa
            </p>
          </div>
          <Link
            to="/recetas"
            className="text-xs sm:text-sm font-semibold text-sage hover:underline inline-flex items-center gap-1 shrink-0"
          >
            Ver todas
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-72 rounded-3xl bg-surface border border-line animate-pulse"
              />
            ))}
          </div>
        ) : sugerencias.length === 0 ? (
          <div className="bg-surface rounded-3xl border border-line p-8 text-center space-y-2">
            <p className="text-base font-semibold text-ink">
              Tu recetario aún está vacío
            </p>
            <p className="text-xs text-muted">
              Agrega tus platos favoritos de la familia en la pestaña Recetas.
            </p>
          </div>
        ) : (
          <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible snap-x snap-mandatory pb-2 -mx-4 px-4 md:mx-0 md:px-0">
            {sugerencias.map((sug) => {
              const { receta } = sug;
              const lista = sug.estado === 'LISTA_PARA_COCINAR';
              const visual = obtenerVisualReceta(receta.nombre);
              const minutos = estimarMinutosPreparacion(
                receta.dificultad,
                receta.pasos.length,
              );
              const falloImg = !!imagenesFallidas[receta.id];

              return (
                <motion.button
                  key={receta.id}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setRecetaAbiertaId(receta.id)}
                  className="snap-start shrink-0 w-[82%] sm:w-[60%] md:w-auto text-left bg-surface rounded-3xl border border-line hover:border-sage/50 overflow-hidden flex flex-col justify-between transition-colors shadow-xs"
                >
                  <div className="w-full">
                    {/* Foto grande */}
                    <div className="relative h-44 w-full bg-gradient-to-br from-sage-soft via-cream to-terra-soft overflow-hidden">
                      {!falloImg ? (
                        <img
                          src={obtenerFotoReceta(
                            receta.nombre,
                            receta.imagenUrl,
                          )}
                          alt={receta.nombre}
                          loading="lazy"
                          onError={(ev) => {
                            ev.currentTarget.onerror = null;
                            ev.currentTarget.src = obtenerSvgRespaldo(
                              receta.nombre,
                            );
                            setImagenesFallidas((prev) => ({
                              ...prev,
                              [receta.id]: true,
                            }));
                          }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-5xl">
                          {visual.emoji}
                        </div>
                      )}

                      {/* Etiqueta humana de disponibilidad */}
                      <span
                        className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold shadow-xs backdrop-blur-md ${
                          lista
                            ? 'bg-sage/95 text-white'
                            : 'bg-surface-solid/95 text-terra-dark'
                        }`}
                      >
                        {lista
                          ? 'Todo en casa'
                          : sug.ingredientesFaltantesCount === 1
                            ? `Solo falta ${sug.ingredientesFaltantes[0]?.nombreProducto ?? sug.ingredientesFaltantes[0]?.nombreIngrediente}`
                            : `Faltan ${sug.ingredientesFaltantesCount} cosas`}
                      </span>

                      {/* Tiempo de preparación */}
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/60 text-white text-xs font-medium backdrop-blur-xs">
                        <Clock className="w-3.5 h-3.5" />
                        {minutos} min
                      </span>
                    </div>

                    {/* Título y descripción cálida */}
                    <div className="p-4 sm:p-5 space-y-1.5">
                      <h3 className="text-lg font-semibold text-ink leading-snug">
                        {receta.nombre}
                      </h3>
                      <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                        {receta.descripcion}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 pb-4 pt-2 flex items-center justify-between text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-sage" />
                      Para {sug.personasSolicitadas}{' '}
                      {sug.personasSolicitadas === 1 ? 'persona' : 'personas'}
                    </span>
                    <span className="font-semibold text-sage">
                      Ver receta →
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </section>

      {/* =========================================================
          BLOQUE 3: "POR ACABARSE" (MÁXIMO 4 ÍTEMS + 1 TOQUE A COMPRAS)
         ========================================================= */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold text-ink">
              Por acabarse
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              Anótalos con un toque para la próxima salida al mercado
            </p>
          </div>
          <Link
            to="/despensa"
            className="text-xs sm:text-sm font-semibold text-muted hover:text-ink shrink-0"
          >
            Ir a despensa
          </Link>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-16 rounded-2xl bg-surface border border-line animate-pulse"
              />
            ))}
          </div>
        ) : porAcabarse.length === 0 ? (
          <div className="bg-surface rounded-3xl border border-line p-6 flex items-center gap-3.5">
            <span className="w-11 h-11 rounded-2xl bg-sage-soft text-sage flex items-center justify-center text-xl shrink-0">
              ✨
            </span>
            <div>
              <p className="text-sm font-semibold text-ink">
                Tu despensa está bien surtida
              </p>
              <p className="text-xs text-muted">
                No tienes ningún producto agotado ni por acabarse hoy.
              </p>
            </div>
          </div>
        ) : (
          <ul className="bg-surface rounded-3xl border border-line divide-y divide-line overflow-hidden">
            {porAcabarse.map((prod) => {
              const agotado = prod.cantidadActual <= 0;
              const yaEnLista = enListaIds.has(prod.id);
              const enviando = enviandoId === prod.id;

              return (
                <li
                  key={prod.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-2xl bg-cream border border-line flex items-center justify-center text-lg shrink-0"
                      aria-hidden="true"
                    >
                      {EMOJI_CATEGORIA[prod.categoria]}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink truncate">
                        {prod.nombre}
                      </p>
                      <span
                        className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          agotado
                            ? 'bg-terra-soft text-terra-dark'
                            : 'bg-cocoa-soft text-cocoa'
                        }`}
                      >
                        {agotado ? 'Agotado' : 'Queda poco'}
                      </span>
                    </div>
                  </div>

                  {yaEnLista ? (
                    <Link
                      to="/compras"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-sage-soft text-sage text-xs font-semibold shrink-0"
                    >
                      <Check className="w-3.5 h-3.5" />
                      En compras
                    </Link>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.94 }}
                      type="button"
                      disabled={enviando}
                      onClick={() => void enviarAComprasUnToque(prod)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-terra hover:bg-terra-dark text-white text-xs font-semibold transition-colors shrink-0 disabled:opacity-60"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {enviando ? 'Anotando...' : 'A compras'}
                    </motion.button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Modal directo para cocinar o enviar faltantes sin salir del Inicio */}
      {recetaAbierta && (
        <RecetaDetalleModal
          sugerencia={recetaAbierta}
          onClose={() => setRecetaAbiertaId(null)}
          onEnviarFaltantes={async (recetaId, numPersonas) => {
            const res = await api.agregarFaltantesReceta(
              recetaId,
              numPersonas,
              miembroActivo?.id ?? null,
            );
            await cargarInicio();
            return res;
          }}
          onMarcarCocinada={async (recetaId, numPersonas) => {
            const res = await api.cocinarReceta(
              recetaId,
              numPersonas,
              miembroActivo?.id ?? null,
            );
            await cargarInicio();
            return res;
          }}
        />
      )}
    </div>
  );
}
