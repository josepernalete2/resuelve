import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChefHat,
  ShoppingBasket,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AgregarFaltantesRecetaResponse,
  CocinarRecetaResponse,
  SugerenciaReceta,
} from '../types/api';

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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2F2E2C]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receta-detalle-titulo"
    >
      <div className="bg-[#FAF7F2] w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-[#E8E2D9] shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="bg-white border-b border-[#E8E2D9] px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                  !tieneFaltantes
                    ? 'bg-[#EEF3EE] text-[#5C7C5E]'
                    : 'bg-[#FDF2EE] text-[#D97757]'
                }`}
              >
                {!tieneFaltantes
                  ? 'Lista para cocinar'
                  : `Falta${sugerencia.ingredientesFaltantesCount === 1 ? '' : 'n'} ${sugerencia.ingredientesFaltantesCount}`}
              </span>
              <span className="text-xs text-[#6E6A63]">
                {ETIQUETA_DIFICULTAD[receta.dificultad] ?? receta.dificultad} ·{' '}
                {ETIQUETA_EPOCA[receta.epoca] ?? receta.epoca}
              </span>
              <span className="text-xs text-[#5C7C5E] font-medium inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                {sugerencia.personasSolicitadas}{' '}
                {sugerencia.personasSolicitadas === 1 ? 'persona' : 'personas'}
              </span>
            </div>
            <h2
              id="receta-detalle-titulo"
              className="text-xl sm:text-2xl font-semibold text-[#2F2E2C]"
            >
              {receta.nombre}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6A63]">
              {receta.descripcion}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar receta"
            className="p-2 rounded-xl text-[#6E6A63] hover:bg-[#FAF7F2] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido scrollable */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-5">
          {mensajeExito && (
            <div className="p-3.5 rounded-xl bg-[#EEF3EE] border border-[#5C7C5E]/30 text-sm text-[#4A664C] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mensajeExito}</span>
            </div>
          )}

          {mensajeError && (
            <div className="p-3.5 rounded-xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344] flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{mensajeError}</span>
            </div>
          )}

          {/* Ingredientes escalados */}
          <section className="bg-white rounded-2xl border border-[#E8E2D9] p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#2F2E2C]">
                Ingredientes escalados
              </h3>
              <span className="text-xs text-[#6E6A63]">
                Base: {receta.porcionesBase} porc. (×{sugerencia.factorEscala})
              </span>
            </div>

            <ul className="divide-y divide-[#E8E2D9]">
              {sugerencia.detalleIngredientes.map((ing) => (
                <li
                  key={ing.ingredienteId}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                        ing.disponible
                          ? 'bg-[#EEF3EE] text-[#5C7C5E]'
                          : 'bg-[#FDF2EE] text-[#D97757]'
                      }`}
                    >
                      {ing.disponible ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <div className="truncate">
                      <span className="font-medium text-[#2F2E2C] capitalize">
                        {ing.nombreProducto ?? ing.nombreIngrediente}
                      </span>
                      {!ing.disponible && (
                        <span className="block text-xs text-[#C26344]">
                          Falta: {formatearCantidad(ing.cantidadFaltante)}{' '}
                          {ing.unidad.toLowerCase()} (tienes{' '}
                          {formatearCantidad(ing.cantidadDisponible)})
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="font-semibold text-[#2F2E2C] shrink-0">
                    {formatearCantidad(ing.cantidadRequerida)}{' '}
                    <span className="text-xs font-normal text-[#6E6A63]">
                      {ing.unidad.toLowerCase()}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* Pasos en formato checklist */}
          <section className="bg-white rounded-2xl border border-[#E8E2D9] p-4 sm:p-5 space-y-3">
            <h3 className="text-base font-semibold text-[#2F2E2C]">
              Preparación paso a paso
            </h3>

            <ol className="space-y-2.5">
              {receta.pasos.map((paso, idx) => {
                const hecho = !!pasosMarcados[idx];
                return (
                  <li key={idx}>
                    <label className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#FAF7F2] cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={hecho}
                        onChange={() => togglePaso(idx)}
                        className="mt-1 h-4 w-4 rounded border-[#D5CCC0] accent-[#5C7C5E] shrink-0"
                      />
                      <span
                        className={`text-sm leading-relaxed ${
                          hecho
                            ? 'line-through text-[#6E6A63]/70'
                            : 'text-[#2F2E2C]'
                        }`}
                      >
                        <strong className="text-[#5C7C5E] mr-1.5">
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
        <div className="bg-white border-t border-[#E8E2D9] px-5 sm:px-6 py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
          {tieneFaltantes && (
            <button
              type="button"
              disabled={enviandoFaltantes}
              onClick={() => void handleEnviarFaltantes()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D97757]/50 bg-[#FDF2EE] hover:bg-[#FCE6DE] text-[#C26344] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <ShoppingBasket className="w-4 h-4" />
              {enviandoFaltantes
                ? 'Enviando...'
                : 'Enviar faltantes a la Lista de Compras'}
            </button>
          )}

          <button
            type="button"
            disabled={cocinando}
            onClick={() => void handleCocinar()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#5C7C5E] hover:bg-[#4A664C] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-60"
          >
            <ChefHat className="w-4 h-4" />
            {cocinando ? 'Descontando despensa...' : 'Marcar como cocinada'}
          </button>
        </div>
      </div>
    </div>
  );
}
