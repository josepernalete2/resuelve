import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CategoriaProducto,
  CrearProductoPayload,
  EstadoRapido,
  UnidadMedida,
} from '../types/api';

interface Props {
  categoriaInicial: CategoriaProducto;
  categoriasDisponibles: CategoriaProducto[];
  onClose: () => void;
  onSubmit: (payload: CrearProductoPayload) => Promise<void>;
}

const ETIQUETA_CATEGORIA: Record<CategoriaProducto, string> = {
  ALIMENTOS: 'Alimentos',
  ASEO_LIMPIEZA: 'Aseo y Limpieza',
  MASCOTAS: 'Mascotas',
};

const UNIDADES: Array<{ value: UnidadMedida; label: string }> = [
  { value: 'KG', label: 'Kilogramos (KG)' },
  { value: 'G', label: 'Gramos (G)' },
  { value: 'L', label: 'Litros (L)' },
  { value: 'ML', label: 'Mililitros (ML)' },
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
  const [ultimoPrecioUnitario, setUltimoPrecioUnitario] = useState('0');
  const [estadoRapido, setEstadoRapido] = useState<EstadoRapido>('LLENO');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const esNoComestible = categoria !== 'ALIMENTOS';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Escribe el nombre del producto.');
      return;
    }

    const cant = Number(cantidadActual);
    const min = Number(stockMinimo);
    const precio = Number(ultimoPrecioUnitario);

    if (Number.isNaN(cant) || cant < 0) {
      setError('La cantidad actual debe ser 0 o mayor.');
      return;
    }
    if (Number.isNaN(min) || min < 0) {
      setError('El stock mínimo debe ser 0 o mayor.');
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
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo agregar el producto.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2F2E2C]/40 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-nuevo-producto-titulo"
    >
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border border-[#E8E2D9] shadow-xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2
              id="modal-nuevo-producto-titulo"
              className="text-xl font-semibold text-[#2F2E2C]"
            >
              Nuevo producto
            </h2>
            <p className="text-xs text-[#6E6A63]">
              Agrégalo a tu despensa para llevar el control.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#6E6A63] hover:bg-[#FAF7F2] transition-colors"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
              Nombre del producto
            </label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Caraotas negras, Café, Cloro..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white transition-colors"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
                Categoría
              </label>
              <select
                value={categoria}
                onChange={(e) =>
                  setCategoria(e.target.value as CategoriaProducto)
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
              >
                {categoriasDisponibles.map((cat) => (
                  <option key={cat} value={cat}>
                    {ETIQUETA_CATEGORIA[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
                Unidad
              </label>
              <select
                value={unidad}
                onChange={(e) => setUnidad(e.target.value as UnidadMedida)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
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
              <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
                Cantidad actual
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={cantidadActual}
                onChange={(e) => setCantidadActual(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
                Stock mínimo
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={stockMinimo}
                onChange={(e) => setStockMinimo(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
              Precio unitario estimado (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={ultimoPrecioUnitario}
              onChange={(e) => setUltimoPrecioUnitario(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
            />
          </div>

          {esNoComestible && (
            <div>
              <label className="block text-sm font-medium text-[#2F2E2C] mb-1.5">
                Estado rápido inicial
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['LLENO', 'MEDIO', 'BAJO'] as EstadoRapido[]).map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setEstadoRapido(est)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      estadoRapido === est
                        ? est === 'BAJO'
                          ? 'bg-[#FDF2EE] border-[#D97757] text-[#D97757]'
                          : 'bg-[#EEF3EE] border-[#5C7C5E] text-[#5C7C5E]'
                        : 'bg-[#FAF7F2] border-[#E8E2D9] text-[#6E6A63]'
                    }`}
                  >
                    {est === 'LLENO'
                      ? 'Lleno'
                      : est === 'MEDIO'
                        ? 'Medio'
                        : 'Bajo'}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-[#6E6A63] hover:bg-[#FAF7F2] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-[#D97757] hover:bg-[#C26344] text-white transition-colors disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Agregar a despensa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
