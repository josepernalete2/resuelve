import confetti from 'canvas-confetti';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChefHat,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type {
  AgregarFaltantesRecetaResponse,
  CocinarRecetaResponse,
  SugerenciaReceta,
} from '../types/api';
import { obtenerFotoReceta, obtenerSvgRespaldo } from '../utils/visual';

interface Props {
  sugerencia: SugerenciaReceta;
  onClose: () => void;
  onEnviarFaltantes: (
    recetaId: string,
    personas: number,
  ) => Promise<AgregarFaltantesRecetaResponse>;
  onMarcarCocinada: (
    recetaId: string,
    personas: number,
  ) => Promise<CocinarRecetaResponse>;
}

const ETIQUETA_DIFICULTAD: Record<string, string> = {
  BASICA: 'Básica',
  INTERMEDIA: 'Intermedia',
  ELABORADA: 'Elaborada',
};

const ETIQUETA_EPOCA: Record<string, string> = {
  DIARIO: 'Diario',
  NAVIDAD: 'Navidad',
  SEMANA_SANTA: 'Semana Santa',
  FAMILIAR: 'Familiar',
};

function formatearCantidad(valor: number): string {
  return Number.isInteger(valor)
    ? String(valor)
    : valor.toLocaleString('es-VE', { maximumFractionDigits: 2 });
}

export default function RecetaDetalleModal({
  sugerencia,
  onClose,
  onEnviarFaltantes,
  onMarcarCocinada,
}: Props) {
  const { receta } = sugerencia;
  const [pasosMarcados, setPasosMarcados] = useState<Record<number, boolean>>(
    {},
  );
  const [enviandoFaltantes, setEnviandoFaltantes] = useState(false);
  const [cocinando, setCocinando] = useState(false);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [mensajeError, setMensajeError] = useState<string | null>(null);

  const tieneFaltantes = sugerencia.ingredientesFaltantes.length > 0;

  function togglePaso(index: number) {
    setPasosMarcados((prev) => ({ ...prev, [index]: !prev[index] }));
  }

  async function handleEnviarFaltantes() {
    try {
      setEnviandoFaltantes(true);
      setMensajeError(null);
      const res = await onEnviarFaltantes(
        receta.id,
        sugerencia.personasSolicitadas,
      );
      if (res.itemsAgregados.length > 0) {
        setMensajeExito(
          `Se enviaron ${res.itemsAgregados.length} ingrediente(s) faltante(s) a tu Lista de Compras.`,
        );
      } else if (res.ingredientesSinProductoEnInventario.length > 0) {
        setMensajeError(
          `Estos ingredientes aún no existen en tu despensa: ${res.ingredientesSinProductoEnInventario.join(', ')}. Agrégalos primero en Despensa.`,
        );
      } else {
        setMensajeExito(res.mensaje ?? 'No faltan ingredientes por agregar.');
      }
    } catch (err) {
      setMensajeError(
        err instanceof Error
          ? err.message
          : 'No se pudieron enviar los faltantes.',
      );
    } finally {
      setEnviandoFaltantes(false);
    }
  }

  async function handleCocinar() {
    try {
      setCocinando(true);
      setMensajeError(null);
      const res = await onMarcarCocinada(
        receta.id,
        sugerencia.personasSolicitadas,
      );
      try {
        void confetti({
          particleCount: 70,
          spread: 65,
          origin: { y: 0.7 },
          colors: ['#5C7C5E', '#D97757', '#34B377', '#A78BFA'],
        });
      } catch {
        // Ignorar si el navegador bloquea canvas
      }
      const avisoStock =
        res.alertasListaCompra.length > 0
          ? ` Además, ${res.alertasListaCompra.length} producto(s) bajaron del mínimo y pasaron a tu Lista de Compras.`
          : '';
      setMensajeExito(
        `¡Buen provecho! Se descontaron ${res.descuentos.length} ingrediente(s) de tu despensa.${avisoStock}`,
      );
    } catch (err) {
      setMensajeError(
        err instanceof Error
          ? err.message
          : 'No se pudo marcar la receta como cocinada.',
      );
    } finally {
      setCocinando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receta-detalle-titulo"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="bg-cream w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl border border-line shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        {/* Foto superior del plato con fallback garantizado */}
        <div className="relative h-44 sm:h-52 w-full bg-cream shrink-0 overflow-hidden">
          <img
            src={obtenerFotoReceta(receta.nombre, receta.imagenUrl)}
            alt={receta.nombre}
            onError={(ev) => {
              ev.currentTarget.onerror = null;
              ev.currentTarget.src = obtenerSvgRespaldo(receta.nombre);
            }}
            className="w-full h-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar receta"
            className="absolute top-3 right-3 p-2 rounded-full bg-black/55 text-white hover:bg-black/75 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cabecera */}
        <div className="bg-surface border-b border-line px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  !tieneFaltantes
                    ? 'bg-sage-soft text-sage'
                    : 'bg-terra-soft text-terra'
                }`}
              >
                {!tieneFaltantes
                  ? 'Lista para cocinar'
                  : `Falta${sugerencia.ingredientesFaltantesCount === 1 ? '' : 'n'} ${sugerencia.ingredientesFaltantesCount}`}
              </span>
              <span className="text-xs text-muted">
                {ETIQUETA_DIFICULTAD[receta.dificultad] ?? receta.dificultad} ·{' '}
                {ETIQUETA_EPOCA[receta.epoca] ?? receta.epoca}
              </span>
              <span className="text-xs text-sage font-medium inline-flex items-center gap-1 font-tech">
                <Users className="w-3.5 h-3.5" />
                {sugerencia.personasSolicitadas}{' '}
                {sugerencia.personasSolicitadas === 1 ? 'persona' : 'personas'}
              </span>
            </div>
            <h2
              id="receta-detalle-titulo"
              className="text-xl sm:text-2xl font-semibold text-ink"
            >
              {receta.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-muted">
              {receta.descripcion}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar receta"
            className="p-2 rounded-xl text-muted hover:bg-cream transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {mensajeExito && (
            <div className="p-3.5 rounded-xl bg-sage-soft border border-sage/30 text-sm text-sage-dark flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {mensajeError && (
            <div className="p-3.5 rounded-xl bg-terra-soft border border-terra/30 text-sm text-terra-dark flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mensajeError}</span>
            </div>
          )}

          {/* Ingredientes escalados */}
          <section className="bg-surface rounded-2xl border border-line p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-ink">
                Ingredientes escalados
              </h3>
              <span className="text-xs text-muted font-tech">
                Base: {receta.porcionesBase} porc. (×{sugerencia.factorEscala})
              </span>
            </div>

            <ul className="divide-y divide-line">
              {sugerencia.detalleIngredientes.map((ing) => (
                <li
                  key={ing.ingredienteId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        ing.disponible
                          ? 'bg-sage-soft text-sage'
                          : 'bg-terra-soft text-terra'
                      }`}
                    >
                      {ing.disponible ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div className="truncate">
                      <span className="font-medium text-ink capitalize">
                        {ing.nombreProducto ?? ing.nombreIngrediente}
                      </span>
                      {!ing.disponible && (
                        <span className="block text-xs text-terra-dark">
                          Falta: {formatearCantidad(ing.cantidadFaltante)}{' '}
                          {ing.unidad.toLowerCase()} (tienes{' '}
                          {formatearCantidad(ing.cantidadDisponible)})
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="font-semibold text-ink font-tech shrink-0">
                    {formatearCantidad(ing.cantidadRequerida)}{' '}
                    <span className="text-xs font-normal text-muted">
                      {ing.unidad.toLowerCase()}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Pasos en formato checklist */}
          <section className="bg-surface rounded-2xl border border-line p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-semibold text-ink">
              Preparación paso a paso
            </h3>

            <ol className="space-y-2.5">
              {receta.pasos.map((paso, idx) => {
                const hecho = !!pasosMarcados[idx];
                return (
                  <li key={idx}>
                    <label className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-cream cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={hecho}
                        onChange={() => togglePaso(idx)}
                        className="mt-1 h-4 w-4 rounded border-line-strong accent-sage shrink-0"
                      />
                      <span
                        className={`text-sm leading-relaxed ${
                          hecho ? 'line-through text-muted/70' : 'text-ink'
                        }`}
                      >
                        <strong className="text-sage mr-1.5 font-tech">
                          {idx + 1}.
                        </strong>
                        {paso}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        {/* Barra de acciones */}
        <div className="bg-surface border-t border-line px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          {tieneFaltantes && (
            <button
              type="button"
              disabled={enviandoFaltantes}
              onClick={() => void handleEnviarFaltantes()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-terra/50 bg-terra-soft text-terra-dark text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <ShoppingBasket className="w-4 h-4" />
              {enviandoFaltantes
                ? 'Enviando...'
                : 'Enviar faltantes a la Lista de Compras'}
            </button>
          )}

          <motion.button
            whileTap={{ scale: 0.96 }}
            type="button"
            disabled={cocinando}
            onClick={() => void handleCocinar()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            <ChefHat className="w-4 h-4" />
            {cocinando ? 'Descontando despensa...' : 'Marcar como cocinada'}
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}
