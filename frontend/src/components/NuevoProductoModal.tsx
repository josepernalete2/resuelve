import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CategoriaProducto,
  CrearProductoPayload,
  EstadoRapido,
  UnidadMedida,
} from '../types/api';
import SelectorImagenCampo from './SelectorImagenCampo';

interface Props {
  categoriaInicial: CategoriaProducto;
  categoriasDisponibles: CategoriaProducto[];
  onClose: () => void;
  onSubmit: (payload: CrearProductoPayload) => Promise<void>;
}

const ETIQUETA_CATEGORIA: Record<CategoriaProducto, string> = {
  ALIMENTOS: 'Comida',
  ASEO_LIMPIEZA: 'Aseo y casa',
  MASCOTAS: 'Mascotas',
};

const UNIDADES: Array<{ value: UnidadMedida; label: string }> = [
  { value: 'KG', label: 'Kilos (kg)' },
  { value: 'G', label: 'Gramos (g)' },
  { value: 'L', label: 'Litros' },
  { value: 'ML', label: 'Mililitros (ml)' },
  { value: 'UNIDAD', label: 'Unidades' },
  { value: 'PAQUETE', label: 'Paquetes' },
];

export default function NuevoProductoModal({
  categoriaInicial,
  categoriasDisponibles,
  onClose,
  onSubmit,
}: Props) {
  const [nombre, setNombre] = useState('');
  const [categoria, setCategoria] =
    useState<CategoriaProducto>(categoriaInicial);
  const [cantidadActual, setCantidadActual] = useState('1');
  const [unidad, setUnidad] = useState<UnidadMedida>('KG');
  const [stockMinimo, setStockMinimo] = useState('1');
  const [ultimoPrecioUnitario, setUltimoPrecioUnitario] = useState('');
  const [imagenUrl, setImagenUrl] = useState('');
  const [densidad, setDensidad] = useState('');
  const [aliasesTexto, setAliasesTexto] = useState('');
  const [mostrarAvanzado, setMostrarAvanzado] = useState(false);
  const [estadoRapido, setEstadoRapido] = useState<EstadoRapido>('LLENO');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const esNoComestible = categoria !== 'ALIMENTOS';
  const soportaDensidad =
    !esNoComestible &&
    (unidad === 'KG' || unidad === 'G' || unidad === 'L' || unidad === 'ML');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Escribe el nombre del producto.');
      return;
    }

    const cant = Number(cantidadActual);
    const min = Number(stockMinimo);
    const precio =
      ultimoPrecioUnitario.trim() === '' ? 0 : Number(ultimoPrecioUnitario);
    const dens = densidad.trim() !== '' ? Number(densidad) : undefined;

    if (Number.isNaN(cant) || cant < 0) {
      setError('La cantidad actual debe ser 0 o mayor.');
      return;
    }
    if (Number.isNaN(min) || min < 0) {
      setError('La cantidad para avisarte debe ser 0 o mayor.');
      return;
    }
    if (dens !== undefined && (Number.isNaN(dens) || dens <= 0)) {
      setError('El valor de equivalencia debe ser mayor a 0.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        nombre: nombre.trim(),
        categoria,
        esComestible: categoria === 'ALIMENTOS',
        cantidadActual: cant,
        unidad,
        stockMinimo: min,
        estadoRapido: esNoComestible ? estadoRapido : null,
        ultimoPrecioUnitario: Number.isNaN(precio) || precio < 0 ? 0 : precio,
        imagenUrl: imagenUrl.trim() || null,
        ...(soportaDensidad && dens !== undefined ? { densidad: dens } : {}),
        aliases: aliasesTexto
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar el producto.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-nuevo-producto-titulo"
    >
      <div className="bg-surface-solid w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-line shadow-xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id="modal-nuevo-producto-titulo"
              className="text-xl font-semibold text-ink"
            >
              Agregar a la despensa
            </h2>
            <p className="text-xs text-muted">
              Anótalo una vez y ajústalo luego con un toque.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-muted hover:bg-cream transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              ¿Qué producto es?
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Caraotas negras, Café, Jabón..."
              className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface transition-colors"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                ¿Dónde va?
              </label>
              <select
                value={categoria}
                onChange={(e) =>
                  setCategoria(e.target.value as CategoriaProducto)
                }
                className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              >
                {categoriasDisponibles.map((cat) => (
                  <option key={cat} value={cat}>
                    {ETIQUETA_CATEGORIA[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                ¿Cómo lo mides?
              </label>
              <select
                value={unidad}
                onChange={(e) => setUnidad(e.target.value as UnidadMedida)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              >
                {UNIDADES.map((u) => (
                  <option key={u.value} value={u.value}>
                    {u.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Cuánto tienes hoy
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={cantidadActual}
                onChange={(e) => setCantidadActual(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Avisarme cuando baje de
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={stockMinimo}
                onChange={(e) => setStockMinimo(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Precio aproximado ($) <span className="text-xs text-muted font-normal">(opcional)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={ultimoPrecioUnitario}
              onChange={(e) => setUltimoPrecioUnitario(e.target.value)}
              placeholder="Ej. 1.50"
              className="w-full px-3.5 py-2.5 rounded-2xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
            />
          </div>

          <SelectorImagenCampo
            valor={imagenUrl}
            onChange={setImagenUrl}
            carpeta="productos"
            etiqueta="Foto del producto (opcional)"
          />

          {esNoComestible && (
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                ¿Cómo está ahora?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['LLENO', 'MEDIO', 'BAJO'] as EstadoRapido[]).map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setEstadoRapido(est)}
                    className={`py-2 rounded-2xl text-xs font-semibold border transition-colors ${
                      estadoRapido === est
                        ? est === 'BAJO'
                          ? 'bg-terra-soft border-terra text-terra'
                          : 'bg-sage-soft border-sage text-sage'
                        : 'bg-cream border-line text-muted'
                    }`}
                  >
                    {est === 'LLENO'
                      ? 'Lleno'
                      : est === 'MEDIO'
                        ? 'A medias'
                        : 'Queda poco'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Opciones avanzadas plegadas para mantener viva toda la lógica de matching y densidad sin abrumar */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setMostrarAvanzado((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
            >
              {mostrarAvanzado ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
              Más detalles opcionales (otros nombres en recetas)
            </button>

            {mostrarAvanzado && (
              <div className="mt-3 space-y-3 p-3.5 rounded-2xl bg-cream/70 border border-line">
                <div>
                  <label className="block text-xs font-medium text-ink mb-1">
                    Otros nombres con los que lo llamas
                  </label>
                  <input
                    type="text"
                    value={aliasesTexto}
                    onChange={(e) => setAliasesTexto(e.target.value)}
                    placeholder="Ej. frijoles negros, harina blanca..."
                    className="w-full px-3 py-2 rounded-xl bg-surface border border-line text-xs focus:outline-none focus:border-sage"
                  />
                </div>

                {soportaDensidad && (
                  <div>
                    <label className="block text-xs font-medium text-ink mb-1">
                      Equivalencia peso/volumen (g/ml)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={densidad}
                      onChange={(e) => setDensidad(e.target.value)}
                      placeholder="1.0 por defecto (ej. 0.92 aceite)"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-line text-xs focus:outline-none focus:border-sage"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-2xl text-sm font-medium text-muted hover:bg-cream transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-terra hover:bg-terra-dark text-white transition-colors disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar en despensa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
