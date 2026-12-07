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
import { obtenerFotoReceta, obtenerSvgRespaldo } from '../utils/visual';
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
  const { hogar, miembroActivo } = useHogar();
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
    const res = await api.cocinarReceta(
      recetaId,
      numPersonas,
      miembroActivo?.id ?? null,
    );
    await cargarSugerencias(personas);
    return res;
  }

  async function handleEnviarFaltantes(recetaId: string, numPersonas: number) {
    return api.agregarFaltantesReceta(
      recetaId,
      numPersonas,
      miembroActivo?.id ?? null,
    );
  }

  function renderTarjeta(sug: SugerenciaReceta) {
    const lista = sug.estado === 'LISTA_PARA_COCINAR';

    return (
      <button
        key={sug.receta.id}
        type="button"
        onClick={() => setRecetaSeleccionadaId(sug.receta.id)}
        className="text-left bg-surface rounded-3xl border border-line hover:border-sage/60 overflow-hidden flex flex-col justify-between transition-all hover:shadow-sm"
      >
        <div className="w-full">
          <div className="relative h-40 w-full bg-cream overflow-hidden">
            <img
              src={obtenerFotoReceta(sug.receta.nombre, sug.receta.imagenUrl)}
              alt={sug.receta.nombre}
              loading="lazy"
              onError={(ev) => {
                ev.currentTarget.onerror = null;
                ev.currentTarget.src = obtenerSvgRespaldo(sug.receta.nombre);
              }}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="p-5 pb-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                  lista
                    ? 'bg-sage-soft text-sage'
                    : 'bg-terra-soft text-terra'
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

              <span className="text-[11px] text-muted">
                {ETIQUETA_DIFICULTAD[sug.receta.dificultad]} ·{' '}
                {ETIQUETA_EPOCA[sug.receta.epoca]}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-ink">
                {sug.receta.nombre}
              </h3>
              <p className="text-xs text-muted line-clamp-2 mt-1">
                {sug.receta.descripcion}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full px-5 pb-5 space-y-2 pt-3 border-t border-line">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted">
              {sug.ingredientesDisponibles}/{sug.totalIngredientes} ingredientes
            </span>
            <span
              className={`font-semibold ${
                lista ? 'text-sage' : 'text-terra'
              }`}
            >
              {sug.porcentajeDisponibilidad}%
            </span>
          </div>

          {!lista && sug.ingredientesFaltantes.length > 0 && (
            <p className="text-xs text-terra-dark bg-terra-soft rounded-xl px-3 py-2">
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
          <p className="text-xs font-semibold uppercase tracking-wider text-sage mb-1">
            Recetario mecánico
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            Recetas según tu despensa
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalNuevaAbierto(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-terra hover:bg-terra-dark text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva Receta
        </button>
      </header>

      {/* Selector rápido: ¿Para cuántas personas vas a cocinar hoy? */}
      <section className="bg-surface rounded-2xl border border-line p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sage-soft text-sage flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              ¿Para cuántas personas vas a cocinar hoy?
            </p>
            <p className="text-xs text-muted">
              Recalculamos los ingredientes al instante según tu despensa.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setPersonas((p) => Math.max(1, p - 1))}
            aria-label="Restar una persona"
            className="w-10 h-10 rounded-xl border border-line bg-cream hover:bg-sage-soft text-ink flex items-center justify-center transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>

          <div className="min-w-[72px] text-center">
            <span className="font-display text-2xl font-semibold text-ink leading-none block">
              {personas}
            </span>
            <span className="text-[11px] text-muted">
              {personas === 1 ? 'persona' : 'personas'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPersonas((p) => p + 1)}
            aria-label="Sumar una persona"
            className="w-10 h-10 rounded-xl border border-line bg-cream hover:bg-sage-soft text-ink flex items-center justify-center transition-colors"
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
                  ? 'bg-sage border-sage text-white'
                  : 'bg-surface border-line text-muted hover:text-ink'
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
          className="px-3.5 py-2 rounded-xl bg-surface border border-line text-xs font-semibold text-ink focus:outline-none focus:border-sage"
        >
          {FILTROS_EPOCA.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 bg-surface rounded-2xl border border-line animate-pulse"
            />
          ))}
        </div>
      ) : sugerenciasFiltradas.length === 0 ? (
        <div className="bg-surface rounded-2xl border border-line p-8 text-center space-y-2">
          <ChefHat className="w-8 h-8 mx-auto text-sage" />
          <p className="text-sm font-medium text-ink">
            No hay recetas que coincidan con los filtros actuales.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Sección 1: Listas para cocinar hoy */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-sage" />
              <h2 className="text-lg font-semibold text-ink">
                Listas para cocinar hoy
              </h2>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sage-soft text-sage">
                {listasParaCocinar.length}
              </span>
            </div>

            {listasParaCocinar.length === 0 ? (
              <p className="text-sm text-muted bg-surface rounded-2xl border border-line p-4">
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
                <span className="w-2.5 h-2.5 rounded-full bg-terra" />
                <h2 className="text-lg font-semibold text-ink">
                  Te faltan ingredientes
                </h2>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-terra-soft text-terra">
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
