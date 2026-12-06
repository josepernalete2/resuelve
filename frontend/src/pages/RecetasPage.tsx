import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  Minus,
  Plus,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import NuevaRecetaModal from '../components/NuevaRecetaModal';
import RecetaDetalleModal from '../components/RecetaDetalleModal';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CrearRecetaPayload,
  DificultadReceta,
  EpocaReceta,
  Producto,
  SugerenciaReceta,
} from '../types/api';

const FILTROS_DIFICULTAD: Array<{
  value: DificultadReceta | 'TODAS';
  label: string;
}> = [
  { value: 'TODAS', label: 'Todas' },
  { value: 'BASICA', label: 'Básica' },
  { value: 'INTERMEDIA', label: 'Intermedia' },
  { value: 'ELABORADA', label: 'Elaborada' },
];

const FILTROS_EPOCA: Array<{ value: EpocaReceta | 'TODAS'; label: string }> = [
  { value: 'TODAS', label: 'Todas las épocas' },
  { value: 'DIARIO', label: 'Diario' },
  { value: 'FAMILIAR', label: 'Familiar' },
  { value: 'NAVIDAD', label: 'Navidad' },
  { value: 'SEMANA_SANTA', label: 'Semana Santa' },
];

const ETIQUETA_DIFICULTAD: Record<DificultadReceta, string> = {
  BASICA: 'Básica',
  INTERMEDIA: 'Intermedia',
  ELABORADA: 'Elaborada',
};

const ETIQUETA_EPOCA: Record<EpocaReceta, string> = {
  DIARIO: 'Diario',
  NAVIDAD: 'Navidad',
  SEMANA_SANTA: 'Semana Santa',
  FAMILIAR: 'Familiar',
};

export default function RecetasPage() {
  const { hogar } = useHogar();
  const [personas, setPersonas] = useState<number>(
    hogar?.cantidadPersonasBase ?? 1,
  );
  const [dificultad, setDificultad] = useState<DificultadReceta | 'TODAS'>(
    'TODAS',
  );
  const [epoca, setEpoca] = useState<EpocaReceta | 'TODAS'>('TODAS');

  const [sugerencias, setSugerencias] = useState<SugerenciaReceta[]>([]);
  const [productosComestibles, setProductosComestibles] = useState<Producto[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [recetaSeleccionadaId, setRecetaSeleccionadaId] = useState<
    string | null
  >(null);
  const [modalNuevaAbierto, setModalNuevaAbierto] = useState(false);

  // Sincroniza el número inicial cuando carga el hogar
  useEffect(() => {
    if (hogar?.cantidadPersonasBase) {
      setPersonas(hogar.cantidadPersonasBase);
    }
  }, [hogar?.cantidadPersonasBase]);

  const cargarSugerencias = useCallback(async (numPersonas: number) => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getSugerenciasRecetas(numPersonas);
      setSugerencias(data.sugerencias);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudieron cargar las recetas.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarSugerencias(personas);
  }, [personas, cargarSugerencias]);

  useEffect(() => {
    void api
      .getProductos('ALIMENTOS')
      .then((prods) =>
        setProductosComestibles(prods.filter((p) => p.esComestible)),
      )
      .catch(() => {});
  }, []);

  const sugerenciasFiltradas = useMemo(() => {
    return sugerencias.filter((s) => {
      if (dificultad !== 'TODAS' && s.receta.dificultad !== dificultad) {
        return false;
      }
      if (epoca !== 'TODAS' && s.receta.epoca !== epoca) {
        return false;
      }
      return true;
    });
  }, [sugerencias, dificultad, epoca]);

  const listasParaCocinar = useMemo(
    () =>
      sugerenciasFiltradas.filter((s) => s.estado === 'LISTA_PARA_COCINAR'),
    [sugerenciasFiltradas],
  );

  const conFaltantes = useMemo(
    () =>
      sugerenciasFiltradas.filter((s) => s.estado !== 'LISTA_PARA_COCINAR'),
    [sugerenciasFiltradas],
  );

  const recetaSeleccionada = useMemo(
    () =>
      sugerencias.find((s) => s.receta.id === recetaSeleccionadaId) ?? null,
    [sugerencias, recetaSeleccionadaId],
  );

  async function handleCrearReceta(payload: CrearRecetaPayload) {
    await api.crearReceta(payload);
    await cargarSugerencias(personas);
  }

  async function handleCocinar(recetaId: string, numPersonas: number) {
    const res = await api.cocinarReceta(recetaId, numPersonas);
    await cargarSugerencias(personas);
    return res;
  }

  async function handleEnviarFaltantes(recetaId: string, numPersonas: number) {
    return api.agregarFaltantesReceta(recetaId, numPersonas);
  }

  function renderTarjeta(sug: SugerenciaReceta) {
    const lista = sug.estado === 'LISTA_PARA_COCINAR';

    return (
      <button
        key={sug.receta.id}
        type="button"
        onClick={() => setRecetaSeleccionadaId(sug.receta.id)}
        className="text-left bg-white rounded-2xl border border-[#E8E2D9] hover:border-[#5C7C5E]/60 p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-sm"
      >
        <div className="space-y-2.5 w-full">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                lista
                  ? 'bg-[#EEF3EE] text-[#5C7C5E]'
                  : 'bg-[#FDF2EE] text-[#D97757]'
              }`}
            >
              {lista ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Lista para cocinar hoy
                </>
              ) : (
                <>
                  <AlertCircle className="w-3.5 h-3.5" />
                  Te falta{sug.ingredientesFaltantesCount === 1 ? '' : 'n'}{' '}
                  {sug.ingredientesFaltantesCount}
                </>
              )}
            </span>

            <span className="text-[11px] text-[#6E6A63]">
              {ETIQUETA_DIFICULTAD[sug.receta.dificultad]} ·{' '}
              {ETIQUETA_EPOCA[sug.receta.epoca]}
            </span>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-[#2F2E2C]">
              {sug.receta.nombre}
            </h3>
            <p className="text-xs text-[#6E6A63] line-clamp-2 mt-1">
              {sug.receta.descripcion}
            </p>
          </div>
        </div>

        <div className="w-full space-y-2 pt-3 border-t border-[#E8E2D9]">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#6E6A63]">
              {sug.ingredientesDisponibles}/{sug.totalIngredientes} ingredientes
            </span>
            <span
              className={`font-semibold ${
                lista ? 'text-[#5C7C5E]' : 'text-[#D97757]'
              }`}
            >
              {sug.porcentajeDisponibilidad}%
            </span>
          </div>

          {!lista && sug.ingredientesFaltantes.length > 0 && (
            <p className="text-xs text-[#C26344] bg-[#FDF2EE] rounded-xl px-3 py-2">
              <strong>Falta:</strong>{' '}
              {sug.ingredientesFaltantes
                .map(
                  (f) =>
                    `${f.nombreProducto ?? f.nombreIngrediente} (${f.cantidadFaltante} ${f.unidad.toLowerCase()})`,
                )
                .join(', ')}
            </p>
          )}
        </div>
      </button>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1">
            Recetario mecánico
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
            Recetas según tu despensa
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalNuevaAbierto(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D97757] hover:bg-[#C26344] text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva Receta
        </button>
      </header>

      {/* Selector rápido: ¿Para cuántas personas vas a cocinar hoy? */}
      <section className="bg-white rounded-2xl border border-[#E8E2D9] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF3EE] text-[#5C7C5E] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[#2F2E2C]">
              ¿Para cuántas personas vas a cocinar hoy?
            </p>
            <p className="text-xs text-[#6E6A63]">
              Recalculamos los ingredientes al instante según tu despensa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPersonas((p) => Math.max(1, p - 1))}
            aria-label="Restar una persona"
            className="w-10 h-10 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#EEF3EE] text-[#2F2E2C] flex items-center justify-center transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="min-w-[72px] text-center">
            <span className="font-display text-2xl font-semibold text-[#2F2E2C] leading-none block">
              {personas}
            </span>
            <span className="text-[11px] text-[#6E6A63]">
              {personas === 1 ? 'persona' : 'personas'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPersonas((p) => p + 1)}
            aria-label="Sumar una persona"
            className="w-10 h-10 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#EEF3EE] text-[#2F2E2C] flex items-center justify-center transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Filtros por dificultad y época */}
      <section className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex items-center gap-1.5 flex-wrap">
          {FILTROS_DIFICULTAD.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setDificultad(f.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                dificultad === f.value
                  ? 'bg-[#5C7C5E] border-[#5C7C5E] text-white'
                  : 'bg-white border-[#E8E2D9] text-[#6E6A63] hover:text-[#2F2E2C]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <select
          value={epoca}
          onChange={(e) => setEpoca(e.target.value as EpocaReceta | 'TODAS')}
          aria-label="Filtrar por época"
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E8E2D9] text-xs font-semibold text-[#2F2E2C] focus:outline-none focus:border-[#5C7C5E]"
        >
          {FILTROS_EPOCA.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 bg-white rounded-2xl border border-[#E8E2D9] animate-pulse"
            />
          ))}
        </div>
      ) : sugerenciasFiltradas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E2D9] p-8 text-center space-y-2">
          <ChefHat className="w-8 h-8 mx-auto text-[#5C7C5E]" />
          <p className="text-sm font-medium text-[#2F2E2C]">
            No hay recetas que coincidan con los filtros actuales.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Sección 1: Listas para cocinar hoy */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#5C7C5E]" />
              <h2 className="text-lg font-semibold text-[#2F2E2C]">
                Listas para cocinar hoy
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#EEF3EE] text-[#5C7C5E]">
                {listasParaCocinar.length}
              </span>
            </div>

            {listasParaCocinar.length === 0 ? (
              <p className="text-sm text-[#6E6A63] bg-white rounded-2xl border border-[#E8E2D9] p-4">
                Con la despensa actual y para {personas}{' '}
                {personas === 1 ? 'persona' : 'personas'}, todavía te faltan
                algunos ingredientes para completar una receta.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {listasParaCocinar.map(renderTarjeta)}
              </div>
            )}
          </section>

          {/* Sección 2: Te faltan ingredientes */}
          {conFaltantes.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97757]" />
                <h2 className="text-lg font-semibold text-[#2F2E2C]">
                  Te faltan ingredientes
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#FDF2EE] text-[#D97757]">
                  {conFaltantes.length}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {conFaltantes.map(renderTarjeta)}
              </div>
            </section>
          )}
        </div>
      )}

      {recetaSeleccionada && (
        <RecetaDetalleModal
          sugerencia={recetaSeleccionada}
          onClose={() => setRecetaSeleccionadaId(null)}
          onEnviarFaltantes={handleEnviarFaltantes}
          onMarcarCocinada={handleCocinar}
        />
      )}

      {modalNuevaAbierto && (
        <NuevaRecetaModal
          productosComestibles={productosComestibles}
          onClose={() => setModalNuevaAbierto(false)}
          onSubmit={handleCrearReceta}
        />
      )}
    </div>
  );
}
