import { Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  CrearRecetaPayload,
  DificultadReceta,
  EpocaReceta,
  Producto,
  UnidadMedida,
} from '../types/api';
import SelectorImagenCampo from './SelectorImagenCampo';

interface Props {
  productosComestibles: Producto[];
  onClose: () => void;
  onSubmit: (payload: CrearRecetaPayload) => Promise<void>;
}

interface FilaIngrediente {
  productoId: string;
  nombreIngrediente: string;
  cantidadRequerida: string;
  unidad: UnidadMedida;
}

const UNIDADES: UnidadMedida[] = ['G', 'KG', 'ML', 'L', 'UNIDAD', 'PAQUETE'];

export default function NuevaRecetaModal({
  productosComestibles,
  onClose,
  onSubmit,
}: Props) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [dificultad, setDificultad] = useState<DificultadReceta>('BASICA');
  const [epoca, setEpoca] = useState<EpocaReceta>('DIARIO');
  const [porcionesBase, setPorcionesBase] = useState('4');
  const [imagenUrl, setImagenUrl] = useState('');
  const [ingredientes, setIngredientes] = useState<FilaIngrediente[]>([
    {
      productoId: productosComestibles[0]?.id ?? '',
      nombreIngrediente: productosComestibles[0]?.nombre ?? '',
      cantidadRequerida: '250',
      unidad: 'G',
    },
  ]);
  const [pasos, setPasos] = useState<string[]>(['']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function actualizarIngrediente(
    idx: number,
    cambios: Partial<FilaIngrediente>,
  ) {
    setIngredientes((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...cambios } : item)),
    );
  }

  function handleSelectProducto(idx: number, prodId: string) {
    const prod = productosComestibles.find((p) => p.id === prodId);
    if (prod) {
      actualizarIngrediente(idx, {
        productoId: prod.id,
        nombreIngrediente: prod.nombre,
        unidad: prod.unidad === 'KG' ? 'G' : prod.unidad === 'L' ? 'ML' : prod.unidad,
      });
    } else {
      actualizarIngrediente(idx, { productoId: '' });
    }
  }

  function agregarIngrediente() {
    setIngredientes((prev) => [
      ...prev,
      { productoId: '', nombreIngrediente: '', cantidadRequerida: '1', unidad: 'G' },
    ]);
  }

  function quitarIngrediente(idx: number) {
    if (ingredientes.length <= 1) return;
    setIngredientes((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const porciones = Number(porcionesBase);
    const pasosLimpios = pasos.map((p) => p.trim()).filter(Boolean);

    if (!nombre.trim()) {
      setError('Escribe el nombre de la receta.');
      return;
    }
    if (!descripcion.trim()) {
      setError('Agrega una breve descripción de la receta.');
      return;
    }
    if (!Number.isInteger(porciones) || porciones < 1) {
      setError('Las porciones base deben ser un número entero mayor o igual a 1.');
      return;
    }
    if (pasosLimpios.length === 0) {
      setError('Agrega al menos un paso de preparación.');
      return;
    }

    const ingredientesLimpios = [];
    for (const ing of ingredientes) {
      const cant = Number(ing.cantidadRequerida);
      if (!ing.nombreIngrediente.trim() || Number.isNaN(cant) || cant <= 0) {
        setError('Completa nombre y cantidad válida en todos los ingredientes.');
        return;
      }
      ingredientesLimpios.push({
        productoId: ing.productoId || null,
        nombreIngrediente: ing.nombreIngrediente.trim(),
        cantidadRequerida: cant,
        unidad: ing.unidad,
      });
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        dificultad,
        epoca,
        porcionesBase: porciones,
        pasos: pasosLimpios,
        imagenUrl: imagenUrl.trim() || null,
        ingredientes: ingredientesLimpios,
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo guardar la receta.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-nueva-receta-titulo"
    >
      <div className="bg-surface w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-line shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <div>
            <h2
              id="modal-nueva-receta-titulo"
              className="text-xl font-semibold text-ink"
            >
              Nueva receta familiar
            </h2>
            <p className="text-xs text-muted">
              Guárdala en tu libreta para que se cruce automáticamente con tu
              despensa.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 rounded-xl text-muted hover:bg-cream"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
        >
          {error && (
            <div className="p-3 rounded-xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">
                Nombre de la receta
              </label>
              <input
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Pabellón criollo, Sopa de pollo..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                Descripción corta
              </label>
              <textarea
                rows={2}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                placeholder="Un plato casero rendidor para el almuerzo..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
              />
            </div>

            <SelectorImagenCampo
              valor={imagenUrl}
              onChange={setImagenUrl}
              carpeta="recetas"
              etiqueta="Foto del plato (opcional)"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Dificultad
                </label>
                <select
                  value={dificultad}
                  onChange={(e) =>
                    setDificultad(e.target.value as DificultadReceta)
                  }
                  className="w-full px-3 py-2.5 rounded-xl bg-cream border border-line text-sm"
                >
                  <option value="BASICA">Básica</option>
                  <option value="INTERMEDIA">Intermedia</option>
                  <option value="ELABORADA">Elaborada</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Época</label>
                <select
                  value={epoca}
                  onChange={(e) => setEpoca(e.target.value as EpocaReceta)}
                  className="w-full px-3 py-2.5 rounded-xl bg-cream border border-line text-sm"
                >
                  <option value="DIARIO">Diario</option>
                  <option value="FAMILIAR">Familiar</option>
                  <option value="NAVIDAD">Navidad</option>
                  <option value="SEMANA_SANTA">Semana Santa</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Porciones base
                </label>
                <input
                  type="number"
                  min="1"
                  value={porcionesBase}
                  onChange={(e) => setPorcionesBase(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-cream border border-line text-sm"
                />
              </div>
            </div>
          </div>

          {/* Ingredientes */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Ingredientes
              </h3>
              <button
                type="button"
                onClick={agregarIngrediente}
                className="text-xs font-semibold text-sage inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar ingrediente
              </button>
            </div>

            <div className="space-y-2.5">
              {ingredientes.map((ing, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-cream border border-line grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                >
                  <select
                    value={ing.productoId}
                    onChange={(e) => handleSelectProducto(idx, e.target.value)}
                    className="sm:col-span-4 px-2.5 py-2 rounded-lg bg-surface border border-line text-xs"
                  >
                    <option value="">Otro / escribir nombre</option>
                    {productosComestibles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nombre}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={ing.nombreIngrediente}
                    onChange={(e) =>
                      actualizarIngrediente(idx, {
                        nombreIngrediente: e.target.value,
                      })
                    }
                    placeholder="Nombre ingrediente"
                    className="sm:col-span-3 px-2.5 py-2 rounded-lg bg-surface border border-line text-xs"
                  />

                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    value={ing.cantidadRequerida}
                    onChange={(e) =>
                      actualizarIngrediente(idx, {
                        cantidadRequerida: e.target.value,
                      })
                    }
                    placeholder="Cant."
                    className="sm:col-span-2 px-2.5 py-2 rounded-lg bg-surface border border-line text-xs"
                  />

                  <select
                    value={ing.unidad}
                    onChange={(e) =>
                      actualizarIngrediente(idx, {
                        unidad: e.target.value as UnidadMedida,
                      })
                    }
                    className="sm:col-span-2 px-2 py-2 rounded-lg bg-surface border border-line text-xs"
                  >
                    {UNIDADES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={ingredientes.length <= 1}
                    onClick={() => quitarIngrediente(idx)}
                    aria-label="Quitar ingrediente"
                    className="sm:col-span-1 p-1.5 text-muted hover:text-terra disabled:opacity-30 justify-self-end"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Pasos */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Pasos de preparación
              </h3>
              <button
                type="button"
                onClick={() => setPasos((prev) => [...prev, ''])}
                className="text-xs font-semibold text-sage inline-flex items-center gap-1 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar paso
              </button>
            </div>

            <div className="space-y-2">
              {pasos.map((paso, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-sage w-5 text-right shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={paso}
                    onChange={(e) =>
                      setPasos((prev) =>
                        prev.map((p, i) => (i === idx ? e.target.value : p)),
                      )
                    }
                    placeholder={`Describe el paso ${idx + 1}...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-cream border border-line text-sm focus:outline-none focus:border-sage focus:bg-surface"
                  />
                  {pasos.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPasos((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-muted hover:text-terra"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-muted hover:bg-cream"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-terra hover:bg-terra-dark text-white transition-colors disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar receta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
