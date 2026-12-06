import {
  ArrowRight,
  Bot,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  DiagnosticoAgenteResponse,
  RespuestaChatAgente,
} from '../types/api';

interface MensajeConversacion {
  rol: 'agente' | 'usuario';
  texto: string;
  tarjetas?: RespuestaChatAgente['tarjetas'];
}

const CHIPS_RAPIDOS = [
  '¿Qué puedo cocinar hoy?',
  '¿Qué compra desbloquea más recetas?',
  '¿Qué falta en la casa?',
  '¿Hay alergias en la familia?',
  '¿Cuánto ha gastado cada quien?',
];

export default function AgenteDrawer() {
  const { hogar, miembroActivo } = useHogar();
  const navigate = useNavigate();

  const [abierto, setAbierto] = useState(false);
  const [diag, setDiag] = useState<DiagnosticoAgenteResponse | null>(null);
  const [mensajes, setMensajes] = useState<MensajeConversacion[]>([]);
  const [entrada, setEntrada] = useState('');
  const [consultando, setConsultando] = useState(false);

  const cargarDiagnosticoInicial = useCallback(async () => {
    try {
      const data = await api.getDiagnosticoAgente(
        hogar?.cantidadPersonasBase,
      );
      setDiag(data);
      setMensajes((prev) => {
        if (prev.length > 0) return prev;
        const saludoNombre = miembroActivo ? ` ${miembroActivo.nombre}` : '';
        return [
          {
            rol: 'agente',
            texto: `¡Hola${saludoNombre}! Soy tu Agente Resuelve. Analizo en tiempo real tu despensa (con conversión exacta de unidades, densidad y sinónimos), las alergias de tu familia y la hoja compartida de compras. Tienes ${data.recetasListas.length} receta(s) listas hoy.`,
            tarjetas: [
              ...data.recetasListas.slice(0, 2).map((r) => ({
                titulo: `🍲 ${r.nombre}`,
                subtitulo: `Lista para ${r.porcionesSolicitadas} persona(s)`,
                etiqueta: '100% stock',
                rutaDestino: '/recetas',
              })),
              ...data.comprasEstrategicas.slice(0, 1).map((c) => ({
                titulo: `💡 Compra clave: ${c.ingrediente}`,
                subtitulo: `Con ~$${c.costoEstimadoUSD.toFixed(2)} desbloqueas: ${c.recetasQueDesbloquea.join(', ')}`,
                etiqueta: `+${c.recetasQueDesbloquea.length} receta(s)`,
                rutaDestino: '/compras',
              })),
            ],
          },
        ];
      });
    } catch {
      // Silencioso hasta que se abra
    }
  }, [hogar?.cantidadPersonasBase, miembroActivo]);

  useEffect(() => {
    if (abierto) {
      void cargarDiagnosticoInicial();
    }
  }, [abierto, cargarDiagnosticoInicial]);

  async function enviarPregunta(textoPregunta: string) {
    const limpio = textoPregunta.trim();
    if (!limpio || consultando) return;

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
              : 'No pude consultar el inventario en este momento.',
        },
      ]);
    } finally {
      setConsultando(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void enviarPregunta(entrada);
  }

  return (
    <>
      {/* Botón flotante del Agente */}
      <motion.button
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.94 }}
        type="button"
        onClick={() => setAbierto(true)}
        aria-label="Abrir Agente Resuelve"
        className="fixed right-4 bottom-22 md:bottom-6 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-sage to-terra text-white text-xs sm:text-sm font-semibold shadow-xl"
      >
        <Sparkles className="w-4 h-4" />
        <span>Agente Resuelve</span>
      </motion.button>

      <AnimatePresence>
        {abierto && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-label="Agente Resuelve"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="w-full max-w-md bg-cream h-full border-l border-line shadow-2xl flex flex-col"
            >
              {/* Cabecera */}
              <div className="aurora-card px-5 py-4 border-b border-line flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sage to-terra text-white flex items-center justify-center shadow-md">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-semibold text-ink leading-none">
                      Agente Resuelve
                    </h2>
                    <span className="text-[11px] text-muted">
                      Analista de despensa, recetas y familia
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  aria-label="Cerrar asistente"
                  className="p-2 rounded-xl bg-surface border border-line text-muted hover:text-ink"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Resumen vivo superior */}
              {diag && (
                <div className="px-4 py-2.5 bg-surface border-b border-line flex items-center justify-between text-[11px] text-muted font-tech">
                  <span>
                    <strong className="text-sage">
                      {diag.recetasListas.length}
                    </strong>{' '}
                    listas hoy
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-terra">
                      {diag.resumenInventario.itemsEnListaCompras}
                    </strong>{' '}
                    en lista (${diag.resumenInventario.presupuestoPendienteUSD.toFixed(2)})
                  </span>
                  {diag.alertasFamiliares.length > 0 && (
                    <>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1 text-terra font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {diag.alertasFamiliares.length} alerta(s)
                      </span>
                    </>
                  )}
                </div>
              )}

              {/* Conversación */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {mensajes.map((m, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col ${
                      m.rol === 'usuario' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                        m.rol === 'usuario'
                          ? 'bg-sage text-white rounded-br-xs'
                          : 'bg-surface border border-line text-ink rounded-bl-xs'
                      }`}
                    >
                      {m.texto}
                    </div>

                    {m.tarjetas && m.tarjetas.length > 0 && (
                      <div className="mt-2 w-full max-w-[92%] space-y-2">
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
                            className="w-full text-left p-3 rounded-2xl bg-surface border border-line hover:border-sage/50 flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-ink truncate">
                                {t.titulo}
                              </p>
                              <p className="text-[11px] text-muted line-clamp-2 mt-0.5">
                                {t.subtitulo}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {t.etiqueta && (
                                <span className="text-[10px] font-semibold font-tech px-2 py-0.5 rounded-full bg-sage-soft text-sage">
                                  {t.etiqueta}
                                </span>
                              )}
                              {t.rutaDestino && (
                                <ArrowRight className="w-3.5 h-3.5 text-muted" />
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {consultando && (
                  <div className="text-xs text-muted italic px-2">
                    Analizando inventario y recetas...
                  </div>
                )}
              </div>

              {/* Chips de preguntas rápidas */}
              <div className="px-4 py-2 border-t border-line bg-surface/60 flex items-center gap-1.5 overflow-x-auto">
                {CHIPS_RAPIDOS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={consultando}
                    onClick={() => void enviarPregunta(chip)}
                    className="px-3 py-1.5 rounded-full bg-cream border border-line hover:border-sage text-[11px] font-medium text-ink whitespace-nowrap transition-colors"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Input */}
              <form
                onSubmit={handleSubmit}
                className="p-3 bg-surface border-t border-line flex items-center gap-2"
              >
                <input
                  type="text"
                  value={entrada}
                  onChange={(e) => setEntrada(e.target.value)}
                  placeholder="Pregúntale al Agente sobre tu despensa..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-cream border border-line text-xs sm:text-sm text-ink focus:outline-none focus:border-sage"
                />
                <button
                  type="submit"
                  disabled={consultando || !entrada.trim()}
                  aria-label="Enviar consulta"
                  className="p-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white transition-colors disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
