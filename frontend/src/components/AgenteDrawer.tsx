import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  PackagePlus,
  Send,
  ShoppingBasket,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  PropuestaActualizacionDespensa,
  RecetaSugeridaAgente,
  RespuestaChatAgente,
  SugerenciaReceta,
} from '../types/api';
import { obtenerFotoReceta, obtenerSvgRespaldo } from '../utils/visual';
import RecetaDetalleModal from './RecetaDetalleModal';

interface MensajeConversacion {
  rol: 'agente' | 'usuario';
  texto: string;
  recetasSugeridas?: RecetaSugeridaAgente[];
  propuestaDespensa?: PropuestaActualizacionDespensa | null;
  tarjetas?: RespuestaChatAgente['tarjetas'];
}

interface AbrirAgenteDetalle {
  pregunta?: string;
}

const EVENTO_ABRIR_AGENTE = 'resuelve:abrir-agente';
export const EVENTO_DESPENSA_ACTUALIZADA = 'resuelve:despensa-actualizada';

export function abrirAgenteResuelve(preguntaInicial?: string): void {
  window.dispatchEvent(
    new CustomEvent<AbrirAgenteDetalle>(EVENTO_ABRIR_AGENTE, {
      detail: { pregunta: preguntaInicial },
    }),
  );
}

const CHIPS_INICIALES = [
  'Desayuno rápido',
  'Algo dulce',
  'Cena con lo que hay',
  'Usar lo que está por vencerse',
];

export default function AgenteDrawer() {
  const { hogar, miembroActivo } = useHogar();
  const navigate = useNavigate();

  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<MensajeConversacion[]>([]);
  const [entrada, setEntrada] = useState('');
  const [consultando, setConsultando] = useState(false);

  // Estados de interacción 1-clic en Rich Cards y Confirmación de Despensa
  const [faltantesEnviados, setFaltantesEnviados] = useState<
    Record<string, boolean>
  >({});
  const [enviandoRecetaId, setEnviandoRecetaId] = useState<string | null>(null);
  const [propuestasConfirmadas, setPropuestasConfirmadas] = useState<
    Record<number, boolean>
  >({});
  const [confirmandoIdx, setConfirmandoIdx] = useState<number | null>(null);

  const [recetaDetalle, setRecetaDetalle] = useState<SugerenciaReceta | null>(
    null,
  );
  const [abriendoRecetaId, setAbriendoRecetaId] = useState<string | null>(null);

  const enviarPregunta = useCallback(
    async (textoPregunta: string) => {
      const limpio = textoPregunta.trim();
      if (!limpio) return;

      setMensajes((prev) => [...prev, { rol: 'usuario', texto: limpio }]);
      setEntrada('');

      try {
        setConsultando(true);
        const res = await api.consultarAgente({
          mensaje: limpio,
          personas: hogar?.cantidadPersonasBase,
          miembroId: miembroActivo?.id ?? null,
        });
        setMensajes((prev) => [
          ...prev,
          {
            rol: 'agente',
            texto: res.respuesta,
            recetasSugeridas: res.recetasSugeridas,
            propuestaDespensa: res.propuestaDespensa ?? null,
            tarjetas: res.tarjetas,
          },
        ]);
      } catch (err) {
        setMensajes((prev) => [
          ...prev,
          {
            rol: 'agente',
            texto:
              err instanceof Error
                ? err.message
                : 'Ahora mismo no pude revisar la cocina, intenta de nuevo en un momento.',
          },
        ]);
      } finally {
        setConsultando(false);
      }
    },
    [hogar?.cantidadPersonasBase, miembroActivo?.id],
  );

  useEffect(() => {
    function manejarEvento(ev: Event) {
      const custom = ev as CustomEvent<AbrirAgenteDetalle>;
      setAbierto(true);
      if (custom.detail?.pregunta) {
        void enviarPregunta(custom.detail.pregunta);
      }
    }
    window.addEventListener(EVENTO_ABRIR_AGENTE, manejarEvento);
    return () =>
      window.removeEventListener(EVENTO_ABRIR_AGENTE, manejarEvento);
  }, [enviarPregunta]);

  async function handleConfirmarPropuesta(
    msgIdx: number,
    propuesta: PropuestaActualizacionDespensa,
  ) {
    if (propuestasConfirmadas[msgIdx] || confirmandoIdx === msgIdx) return;
    try {
      setConfirmandoIdx(msgIdx);
      await api.confirmarPropuestaDespensa(
        propuesta.items,
        miembroActivo?.id ?? null,
      );
      setPropuestasConfirmadas((prev) => ({ ...prev, [msgIdx]: true }));
      window.dispatchEvent(new CustomEvent(EVENTO_DESPENSA_ACTUALIZADA));
    } catch (err) {
      setMensajes((prev) => [
        ...prev,
        {
          rol: 'agente',
          texto:
            err instanceof Error
              ? err.message
              : 'No se pudo actualizar la despensa en este momento.',
        },
      ]);
    } finally {
      setConfirmandoIdx(null);
    }
  }

  async function handleAgregarFaltantesCard(card: RecetaSugeridaAgente) {
    const clave = card.recetaId ?? card.titulo;
    if (faltantesEnviados[clave] || enviandoRecetaId === clave) return;

    if (!card.recetaId) {
      navigate('/compras');
      setAbierto(false);
      return;
    }

    try {
      setEnviandoRecetaId(clave);
      await api.agregarFaltantesReceta(
        card.recetaId,
        hogar?.cantidadPersonasBase ?? 1,
        miembroActivo?.id ?? null,
      );
      setFaltantesEnviados((prev) => ({ ...prev, [clave]: true }));
    } catch {
      navigate('/compras');
      setAbierto(false);
    } finally {
      setEnviandoRecetaId(null);
    }
  }

  async function handleAbrirPasoAPaso(card: RecetaSugeridaAgente) {
    if (!card.recetaId) {
      navigate('/recetas');
      setAbierto(false);
      return;
    }

    try {
      setAbriendoRecetaId(card.recetaId);
      const data = await api.getSugerenciasRecetas(
        hogar?.cantidadPersonasBase ?? 1,
      );
      const encontrada = data.sugerencias.find(
        (s) => s.receta.id === card.recetaId,
      );
      if (encontrada) {
        setRecetaDetalle(encontrada);
      } else {
        navigate('/recetas');
        setAbierto(false);
      }
    } catch {
      navigate('/recetas');
      setAbierto(false);
    } finally {
      setAbriendoRecetaId(null);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!consultando) {
      void enviarPregunta(entrada);
    }
  }

  const saludoNombre = miembroActivo?.nombre
    ? `, ${miembroActivo.nombre}`
    : '';

  return (
    <>
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.95 }}
        type="button"
        onClick={() => setAbierto(true)}
        aria-label="Abrir ayudante de cocina"
        className="fixed right-4 bottom-24 md:bottom-6 z-30 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-sage hover:bg-sage-dark text-white text-xs sm:text-sm font-semibold shadow-lg transition-colors"
      >
        <Sparkles className="w-4 h-4" />
        <span className="hidden sm:inline">Ayudante de cocina</span>
        <span className="sm:hidden">Ideas</span>
      </motion.button>

      <AnimatePresence>
        {abierto && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Ayudante de cocina"
            onClick={(e) => {
              if (e.target === e.currentTarget) setAbierto(false);
            }}
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="w-full max-w-md bg-cream h-full border-l border-line shadow-2xl flex flex-col"
            >
              {/* Cabecera */}
              <div className="bg-surface px-5 py-4 border-b border-line flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sage-soft text-sage flex items-center justify-center">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-ink leading-none">
                      Ayudante de cocina
                    </h2>
                    <span className="text-xs text-muted">
                      Ideas de comida o anotar tus compras por voz/texto
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  aria-label="Cerrar ayudante"
                  className="p-2 rounded-xl text-muted hover:bg-cream hover:text-ink transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cuerpo del chat */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {mensajes.length === 0 ? (
                  <div className="h-full flex flex-col justify-center py-6 px-2 space-y-5">
                    <div className="text-center space-y-2">
                      <div className="w-14 h-14 mx-auto rounded-3xl bg-sage-soft text-sage flex items-center justify-center">
                        <Sparkles className="w-7 h-7" />
                      </div>
                      <h3 className="text-xl font-semibold text-ink">
                        ¡Hola{saludoNombre}! ¿Qué hacemos hoy?
                      </h3>
                      <p className="text-xs sm:text-sm text-muted max-w-xs mx-auto leading-relaxed">
                        Toca una idea o dime lo que compraste (ej.{' '}
                        <em>“Compré 2 kilos de arroz y un cartón de huevos”</em>).
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {CHIPS_INICIALES.map((chip) => (
                        <motion.button
                          key={chip}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          disabled={consultando}
                          onClick={() => void enviarPregunta(chip)}
                          className="w-full text-left px-4 py-3.5 rounded-2xl bg-surface border border-line hover:border-sage/60 flex items-center justify-between gap-3 transition-colors shadow-2xs"
                        >
                          <span className="text-sm font-semibold text-ink">
                            {chip}
                          </span>
                          <ArrowRight className="w-4 h-4 text-sage shrink-0" />
                        </motion.button>
                      ))}
                    </div>
                  </div>
                ) : (
                  mensajes.map((m, idx) => {
                    const confirmada = !!propuestasConfirmadas[idx];
                    const ejecutando = confirmandoIdx === idx;

                    return (
                      <div
                        key={idx}
                        className={`flex flex-col ${
                          m.rol === 'usuario' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            m.rol === 'usuario'
                              ? 'bg-sage text-white rounded-br-xs'
                              : 'bg-surface border border-line text-ink rounded-bl-xs'
                          }`}
                        >
                          {m.texto}
                        </div>

                        {/* TARJETA DE CONFIRMACIÓN DE 1 CLIC PARA ACTUALIZAR DESPENSA */}
                        {m.propuestaDespensa && (
                          <div className="mt-3 w-full rounded-3xl bg-surface border border-sage/40 p-4 space-y-3 shadow-xs">
                            <div className="flex items-center gap-2.5">
                              <span className="w-9 h-9 rounded-2xl bg-sage-soft text-sage flex items-center justify-center shrink-0">
                                <PackagePlus className="w-4 h-4" />
                              </span>
                              <h4 className="text-sm font-semibold text-ink">
                                {m.propuestaDespensa.tituloConfirmacion}
                              </h4>
                            </div>

                            <ul className="divide-y divide-line bg-cream/60 rounded-2xl px-3.5 py-1 border border-line">
                              {m.propuestaDespensa.items.map((it, iIdx) => (
                                <li
                                  key={`${it.nombre}-${iIdx}`}
                                  className="py-2.5 flex items-center justify-between gap-2 text-xs"
                                >
                                  <div>
                                    <span className="font-semibold text-ink">
                                      {it.nombre}
                                    </span>
                                    {it.accion === 'CREAR_NUEVO' && (
                                      <span className="ml-1.5 text-[10px] px-2 py-0.5 rounded-full bg-terra-soft text-terra font-semibold">
                                        Nuevo
                                      </span>
                                    )}
                                  </div>
                                  <span className="font-semibold text-sage">
                                    +{it.cantidad} {it.unidad.toLowerCase()}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            {confirmada ? (
                              <div className="w-full py-2.5 px-4 rounded-2xl bg-sage-soft text-sage text-xs font-semibold flex items-center justify-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4" />
                                ¡Listo! Productos sumados a tu despensa
                              </div>
                            ) : (
                              <motion.button
                                whileTap={{ scale: 0.97 }}
                                type="button"
                                disabled={ejecutando}
                                onClick={() =>
                                  void handleConfirmarPropuesta(
                                    idx,
                                    m.propuestaDespensa!,
                                  )
                                }
                                className="w-full py-3 px-4 rounded-2xl bg-sage hover:bg-sage-dark text-white text-xs sm:text-sm font-semibold shadow-2xs transition-colors disabled:opacity-60"
                              >
                                {ejecutando
                                  ? 'Actualizando despensa...'
                                  : 'Confirmar y agregar a despensa'}
                              </motion.button>
                            )}
                          </div>
                        )}

                        {/* RICH CARDS DE RECETAS ESTRUCTURADAS */}
                        {m.recetasSugeridas && m.recetasSugeridas.length > 0 && (
                          <div className="mt-3 w-full space-y-3">
                            {m.recetasSugeridas.map((card, cIdx) => {
                              const tieneTodo =
                                card.estadoIngredientes === 'tienes_todo';
                              const clave = card.recetaId ?? card.titulo;
                              const yaEnviado = !!faltantesEnviados[clave];
                              const primerFaltante =
                                card.ingredientesFaltantes[0] ?? 'ingredientes';
                              const textoAmbar =
                                card.ingredientesFaltantes.length === 1
                                  ? `Te falta ${primerFaltante}`
                                  : `Te faltan ${card.ingredientesFaltantes.length} ingredientes`;

                              return (
                                <article
                                  key={`${clave}-${cIdx}`}
                                  className="rounded-3xl bg-surface border border-line overflow-hidden shadow-xs"
                                >
                                  <div className="relative h-40 w-full bg-cream overflow-hidden">
                                    <img
                                      src={obtenerFotoReceta(
                                        card.titulo,
                                        card.imagenUrl,
                                      )}
                                      alt={card.titulo}
                                      loading="lazy"
                                      onError={(ev) => {
                                        ev.currentTarget.onerror = null;
                                        ev.currentTarget.src =
                                          obtenerSvgRespaldo(card.titulo);
                                      }}
                                      className="w-full h-full object-cover"
                                    />

                                    <span
                                      className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold shadow-xs backdrop-blur-md ${
                                        tieneTodo
                                          ? 'bg-sage text-white'
                                          : 'bg-amber-100/95 text-amber-900 border border-amber-300/70'
                                      }`}
                                    >
                                      {tieneTodo ? 'Tienes todo' : textoAmbar}
                                    </span>

                                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/65 text-white text-[11px] font-medium">
                                      <Clock className="w-3 h-3" />
                                      {card.tiempoEstimado}
                                    </span>
                                  </div>

                                  <div className="p-4 space-y-3">
                                    <div>
                                      <h4 className="text-base font-semibold text-ink leading-snug">
                                        {card.titulo}
                                      </h4>
                                      <p className="text-xs text-muted line-clamp-2 mt-1 leading-relaxed">
                                        {card.resumen}
                                      </p>
                                    </div>

                                    {!tieneTodo &&
                                      card.ingredientesFaltantes.length > 0 && (
                                        <p className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-500/10 rounded-xl px-3 py-1.5">
                                          Falta:{' '}
                                          {card.ingredientesFaltantes.join(', ')}
                                        </p>
                                      )}

                                    <div className="flex flex-col sm:flex-row gap-2 pt-1">
                                      {!tieneTodo &&
                                        card.ingredientesFaltantes.length >
                                          0 && (
                                          <button
                                            type="button"
                                            disabled={
                                              yaEnviado ||
                                              enviandoRecetaId === clave
                                            }
                                            onClick={() =>
                                              void handleAgregarFaltantesCard(
                                                card,
                                              )
                                            }
                                            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                                              yaEnviado
                                                ? 'bg-sage-soft border-sage/30 text-sage'
                                                : 'bg-terra-soft border-terra/40 text-terra-dark hover:bg-terra hover:text-white'
                                            }`}
                                          >
                                            {yaEnviado ? (
                                              <>
                                                <Check className="w-3.5 h-3.5" />
                                                En compras
                                              </>
                                            ) : (
                                              <>
                                                <ShoppingBasket className="w-3.5 h-3.5" />
                                                {enviandoRecetaId === clave
                                                  ? 'Anotando...'
                                                  : 'Agregar faltantes a compras'}
                                              </>
                                            )}
                                          </button>
                                        )}

                                      {card.recetaId && (
                                        <button
                                          type="button"
                                            disabled={
                                            abriendoRecetaId === card.recetaId
                                          }
                                          onClick={() =>
                                            void handleAbrirPasoAPaso(card)
                                          }
                                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage hover:bg-sage-dark text-white text-xs font-semibold transition-colors disabled:opacity-60"
                                        >
                                          <BookOpen className="w-3.5 h-3.5" />
                                          {abriendoRecetaId === card.recetaId
                                            ? 'Abriendo...'
                                            : 'Ver paso a paso'}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}

                        {m.tarjetas && m.tarjetas.length > 0 && (
                          <div className="mt-2.5 w-full max-w-[94%] space-y-2">
                            {m.tarjetas.map((t, tIdx) => (
                              <button
                                key={tIdx}
                                type="button"
                                onClick={() => {
                                  if (t.rutaDestino) {
                                    navigate(t.rutaDestino);
                                    setAbierto(false);
                                  }
                                }}
                                className="w-full text-left p-3.5 rounded-2xl bg-surface border border-line hover:border-sage/50 flex items-center justify-between gap-2 transition-colors"
                              >
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-ink truncate">
                                    {t.titulo}
                                  </p>
                                  <p className="text-xs text-muted line-clamp-2 mt-0.5">
                                    {t.subtitulo}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  {t.etiqueta && (
                                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-sage-soft text-sage">
                                      {t.etiqueta}
                                    </span>
                                  )}
                                  {t.rutaDestino && (
                                    <ArrowRight className="w-4 h-4 text-muted" />
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {consultando && (
                  <div className="text-xs text-muted px-2">
                    Revisando tu despensa...
                  </div>
                )}
              </div>

              {mensajes.length > 0 && (
                <div className="px-4 py-2 border-t border-line bg-surface/60 flex items-center gap-1.5 overflow-x-auto">
                  {CHIPS_INICIALES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={consultando}
                      onClick={() => void enviarPregunta(chip)}
                      className="px-3 py-1.5 rounded-full bg-cream border border-line hover:border-sage text-xs font-medium text-ink whitespace-nowrap transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleSubmit}
                className="p-3 bg-surface border-t border-line flex items-center gap-2"
              >
                <input
                  type="text"
                  value={entrada}
                  onChange={(e) => setEntrada(e.target.value)}
                  placeholder="Ej. Compré 2 kilos de arroz y un cartón de huevos..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-cream border border-line text-sm text-ink focus:outline-none focus:border-sage"
                />
                <button
                  type="submit"
                  disabled={consultando || !entrada.trim()}
                  aria-label="Enviar"
                  className="p-2.5 rounded-xl bg-terra hover:bg-terra-dark text-white transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {recetaDetalle && (
        <RecetaDetalleModal
          sugerencia={recetaDetalle}
          onClose={() => setRecetaDetalle(null)}
          onEnviarFaltantes={async (recetaId, numPersonas) =>
            api.agregarFaltantesReceta(
              recetaId,
              numPersonas,
              miembroActivo?.id ?? null,
            )
          }
          onMarcarCocinada={async (recetaId, numPersonas) =>
            api.cocinarReceta(
              recetaId,
              numPersonas,
              miembroActivo?.id ?? null,
            )
          }
        />
      )}
    </>
  );
}
