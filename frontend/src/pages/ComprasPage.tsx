import {
  CheckCircle2,
  PawPrint,
  Plus,
  ShoppingBasket,
  Sparkles,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CategoriaProducto,
  ListaCompraItemConProducto,
  ListaComprasResponse,
  OrigenListaCompra,
  Producto,
} from '../types/api';

const CATEGORIAS_META: Array<{
  id: CategoriaProducto;
  label: string;
  icon: typeof UtensilsCrossed;
}> = [
  { id: 'ALIMENTOS', label: 'Alimentos', icon: UtensilsCrossed },
  { id: 'ASEO_LIMPIEZA', label: 'Aseo y Limpieza', icon: Sparkles },
  { id: 'MASCOTAS', label: 'Mascotas', icon: PawPrint },
];

const ORIGEN_LABEL: Record<OrigenListaCompra, string> = {
  STOCK_BAJO: 'Stock bajo',
  RECETA: 'Receta',
  MANUAL: 'Manual',
};

interface EdicionItem {
  cantidad: string;
  precio: string;
}

export default function ComprasPage() {
  const { hogar } = useHogar();
  const [lista, setLista] = useState<ListaComprasResponse | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [marcados, setMarcados] = useState<Record<string, boolean>>({});
  const [ediciones, setEdiciones] = useState<Record<string, EdicionItem>>({});

  // Formulario rápido para agregar ítem manual
  const [mostrarAgregar, setMostrarAgregar] = useState(false);
  const [productoNuevoId, setProductoNuevoId] = useState('');
  const [cantidadNueva, setCantidadNueva] = useState('1');
  const [precioNuevo, setPrecioNuevo] = useState('');
  const [agregando, setAgregando] = useState(false);

  const [finalizando, setFinalizando] = useState(false);
  const [confirmacion, setConfirmacion] = useState<string | null>(null);

  const cargarDatos = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [listaData, prodsData] = await Promise.all([
        api.getListaCompras(),
        api.getProductos(),
      ]);
      setLista(listaData);
      setProductos(prodsData);

      const todosItems: ListaCompraItemConProducto[] = [
        ...listaData.categorias.ALIMENTOS,
        ...listaData.categorias.ASEO_LIMPIEZA,
        ...listaData.categorias.MASCOTAS,
      ];
      setEdiciones((prev) => {
        const next: Record<string, EdicionItem> = {};
        for (const item of todosItems) {
          next[item.id] = prev[item.id] ?? {
            cantidad: String(item.cantidadAComprar),
            precio: String(item.precioEstimadoUnitario),
          };
        }
        return next;
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar la lista de compras.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarDatos();
  }, [cargarDatos]);

  const todosLosItems = useMemo(() => {
    if (!lista) return [];
    return [
      ...lista.categorias.ALIMENTOS,
      ...lista.categorias.ASEO_LIMPIEZA,
      ...lista.categorias.MASCOTAS,
    ];
  }, [lista]);

  const tasa =
    hogar?.tasaCambioReferencia ?? lista?.tasaCambioReferencia ?? 1;

  // Presupuesto estimado total dinámico según cantidades/precios editados
  const presupuestoEstimadoTotal = useMemo(() => {
    return todosLosItems.reduce((acc, item) => {
      const ed = ediciones[item.id];
      const cant = ed ? Number(ed.cantidad) : item.cantidadAComprar;
      const precio = ed ? Number(ed.precio) : item.precioEstimadoUnitario;
      if (Number.isNaN(cant) || Number.isNaN(precio)) return acc;
      return acc + Math.max(0, cant) * Math.max(0, precio);
    }, 0);
  }, [todosLosItems, ediciones]);

  const itemsMarcados = useMemo(
    () => todosLosItems.filter((item) => marcados[item.id]),
    [todosLosItems, marcados],
  );

  const totalMarcados = useMemo(() => {
    return itemsMarcados.reduce((acc, item) => {
      const ed = ediciones[item.id];
      const cant = ed ? Number(ed.cantidad) : item.cantidadAComprar;
      const precio = ed ? Number(ed.precio) : item.precioEstimadoUnitario;
      if (Number.isNaN(cant) || Number.isNaN(precio)) return acc;
      return acc + Math.max(0, cant) * Math.max(0, precio);
    }, 0);
  }, [itemsMarcados, ediciones]);

  function toggleMarcado(id: string) {
    setMarcados((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function actualizarEdicion(id: string, campo: keyof EdicionItem, val: string) {
    setEdiciones((prev) => ({
      ...prev,
      [id]: {
        cantidad: prev[id]?.cantidad ?? '1',
        precio: prev[id]?.precio ?? '0',
        [campo]: val,
      },
    }));
  }

  async function guardarCambioEnServidor(item: ListaCompraItemConProducto) {
    const ed = ediciones[item.id];
    if (!ed) return;
    const cant = Number(ed.cantidad);
    const precio = Number(ed.precio);
    if (
      Number.isNaN(cant) ||
      cant <= 0 ||
      Number.isNaN(precio) ||
      precio < 0
    ) {
      return;
    }
    if (
      cant === item.cantidadAComprar &&
      precio === item.precioEstimadoUnitario
    ) {
      return;
    }
    try {
      await api.actualizarItemLista(item.id, {
        cantidadAComprar: cant,
        precioEstimadoUnitario: precio,
      });
    } catch {
      // Se reenviará al finalizar si falla el guardado silencioso
    }
  }

  async function handleEliminar(id: string) {
    try {
      await api.eliminarItemLista(id);
      setMarcados((prev) => {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      });
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo eliminar el ítem.',
      );
    }
  }

  async function handleAgregarManual(e: FormEvent) {
    e.preventDefault();
    if (!productoNuevoId) {
      setError('Selecciona un producto de tu despensa.');
      return;
    }
    const cant = Number(cantidadNueva);
    const precio =
      precioNuevo.trim() === '' ? undefined : Number(precioNuevo);
    if (Number.isNaN(cant) || cant <= 0) {
      setError('La cantidad a comprar debe ser mayor a 0.');
      return;
    }

    try {
      setAgregando(true);
      setError(null);
      await api.agregarItemLista({
        productoId: productoNuevoId,
        cantidadAComprar: cant,
        precioEstimadoUnitario: precio,
        origen: 'MANUAL',
      });
      setProductoNuevoId('');
      setCantidadNueva('1');
      setPrecioNuevo('');
      setMostrarAgregar(false);
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo agregar a la lista.',
      );
    } finally {
      setAgregando(false);
    }
  }

  async function handleFinalizarCompra() {
    if (itemsMarcados.length === 0) {
      setError(
        'Marca con el checkbox al menos un producto que hayas puesto en el carrito.',
      );
      return;
    }

    const payload = itemsMarcados.map((item) => {
      const ed = ediciones[item.id];
      const cant = ed ? Number(ed.cantidad) : item.cantidadAComprar;
      const precio = ed ? Number(ed.precio) : item.precioEstimadoUnitario;
      return {
        itemId: item.id,
        cantidadComprada: Number.isNaN(cant) || cant <= 0 ? item.cantidadAComprar : cant,
        precioRealUnitario:
          Number.isNaN(precio) || precio < 0
            ? item.precioEstimadoUnitario
            : precio,
      };
    });

    try {
      setFinalizando(true);
      setError(null);
      const res = await api.finalizarCompra(payload);
      setMarcados({});
      setConfirmacion(
        `¡Compra registrada! Se sumaron ${res.itemsProcesados} producto(s) a tu despensa y se registró un gasto de $${res.gasto.montoTotal.toFixed(2)}.`,
      );
      await cargarDatos();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo finalizar la compra.',
      );
    } finally {
      setFinalizando(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Cabecera */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1">
            Supermercado y mercado
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
            Lista de compras
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setMostrarAgregar((v) => !v)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-[#E8E2D9] hover:border-[#5C7C5E] text-sm font-semibold text-[#2F2E2C] transition-colors"
        >
          <Plus className="w-4 h-4 text-[#5C7C5E]" />
          Agregar producto
        </button>
      </header>

      {/* Barra superior fija con Presupuesto Estimado Total */}
      <section className="sticky top-16 z-20 bg-[#5C7C5E] text-white rounded-2xl p-4 sm:p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-white/80 font-medium">
            Presupuesto estimado total ({todosLosItems.length}{' '}
            {todosLosItems.length === 1 ? 'ítem' : 'ítems'})
          </p>
          <div className="flex items-baseline gap-2.5 mt-0.5 flex-wrap">
            <span className="font-display text-2xl sm:text-3xl font-semibold">
              ${presupuestoEstimadoTotal.toFixed(2)}{' '}
              <span className="text-sm font-sans font-normal text-white/85">
                {lista?.monedaPrincipal ?? 'USD'}
              </span>
            </span>
            {tasa > 1 && (
              <span className="text-xs sm:text-sm text-white/90 bg-white/15 px-2.5 py-0.5 rounded-full">
                ≈ Bs{' '}
                {(presupuestoEstimadoTotal * tasa).toLocaleString('es-VE', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          disabled={finalizando || itemsMarcados.length === 0}
          onClick={() => void handleFinalizarCompra()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D97757] hover:bg-[#C26344] text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingBasket className="w-4 h-4" />
          {finalizando
            ? 'Finalizando...'
            : itemsMarcados.length > 0
              ? `Finalizar compra (${itemsMarcados.length} · $${totalMarcados.toFixed(2)})`
              : 'Finalizar compra'}
        </button>
      </section>

      {/* Formulario rápido manual */}
      {mostrarAgregar && (
        <form
          onSubmit={handleAgregarManual}
          className="bg-white rounded-2xl border border-[#E8E2D9] p-4 sm:p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#2F2E2C]">
            Agregar ítem manualmente
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <select
              value={productoNuevoId}
              onChange={(e) => {
                const id = e.target.value;
                setProductoNuevoId(id);
                const prod = productos.find((p) => p.id === id);
                if (prod) setPrecioNuevo(String(prod.ultimoPrecioUnitario));
              }}
              className="sm:col-span-5 px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
            >
              <option value="">Selecciona un producto...</option>
              {productos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} ({p.unidad.toLowerCase()})
                </option>
              ))}
            </select>

            <input
              type="number"
              step="any"
              min="0.01"
              value={cantidadNueva}
              onChange={(e) => setCantidadNueva(e.target.value)}
              placeholder="Cantidad"
              className="sm:col-span-2 px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
            />

            <input
              type="number"
              step="0.01"
              min="0"
              value={precioNuevo}
              onChange={(e) => setPrecioNuevo(e.target.value)}
              placeholder="Precio USD"
              className="sm:col-span-3 px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E8E2D9] text-sm"
            />

            <button
              type="submit"
              disabled={agregando}
              className="sm:col-span-2 px-4 py-2.5 rounded-xl bg-[#5C7C5E] hover:bg-[#4A664C] text-white text-sm font-semibold disabled:opacity-60"
            >
              {agregando ? '...' : 'Agregar'}
            </button>
          </div>
        </form>
      )}

      {confirmacion && (
        <div className="p-4 rounded-2xl bg-[#EEF3EE] border border-[#5C7C5E]/30 text-sm text-[#4A664C] flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{confirmacion}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
          {error}
        </div>
      )}

      {/* Listado agrupado por categoría */}
      {loading ? (
        <div className="space-y-4">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-36 bg-white rounded-2xl border border-[#E8E2D9] animate-pulse"
            />
          ))}
        </div>
      ) : todosLosItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E2D9] p-10 text-center space-y-2">
          <ShoppingBasket className="w-9 h-9 mx-auto text-[#5C7C5E]" />
          <p className="text-base font-semibold text-[#2F2E2C]">
            Tu lista de compras está vacía
          </p>
          <p className="text-xs text-[#6E6A63] max-w-sm mx-auto">
            Cuando un producto baje del stock mínimo, envíes faltantes desde una
            receta o agregues algo manualmente, aparecerá aquí.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {CATEGORIAS_META.map(({ id, label, icon: Icon }) => {
            const itemsCat = lista?.categorias[id] ?? [];
            if (itemsCat.length === 0) return null;

            return (
              <section
                key={id}
                className="bg-white rounded-2xl border border-[#E8E2D9] overflow-hidden"
              >
                <div className="px-5 py-3.5 bg-[#FAF7F2] border-b border-[#E8E2D9] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#5C7C5E]" />
                    <h2 className="text-sm font-semibold text-[#2F2E2C]">
                      {label}
                    </h2>
                  </div>
                  <span className="text-xs text-[#6E6A63]">
                    {itemsCat.length}{' '}
                    {itemsCat.length === 1 ? 'producto' : 'productos'}
                  </span>
                </div>

                <ul className="divide-y divide-[#E8E2D9]">
                  {itemsCat.map((item) => {
                    const checked = !!marcados[item.id];
                    const ed = ediciones[item.id] ?? {
                      cantidad: String(item.cantidadAComprar),
                      precio: String(item.precioEstimadoUnitario),
                    };
                    const subtotal =
                      (Number(ed.cantidad) || 0) * (Number(ed.precio) || 0);

                    return (
                      <li
                        key={item.id}
                        className={`p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          checked ? 'bg-[#EEF3EE]/50' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMarcado(item.id)}
                            aria-label={`Marcar ${item.producto.nombre} como comprado`}
                            className="mt-1 h-5 w-5 rounded border-[#D5CCC0] accent-[#5C7C5E] cursor-pointer shrink-0"
                          />
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-semibold ${
                                checked
                                  ? 'line-through text-[#6E6A63]'
                                  : 'text-[#2F2E2C]'
                              }`}
                            >
                              {item.producto.nombre}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FAF7F2] border border-[#E8E2D9] text-[#6E6A63]">
                                {ORIGEN_LABEL[item.origen]}
                              </span>
                              <span className="text-xs text-[#6E6A63]">
                                Subtotal: <strong>${subtotal.toFixed(2)}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 pl-8 sm:pl-0 flex-wrap">
                          <label className="flex items-center gap-1 text-xs text-[#6E6A63]">
                            <span>Cant.</span>
                            <input
                              type="number"
                              step="any"
                              min="0.01"
                              value={ed.cantidad}
                              onChange={(e) =>
                                actualizarEdicion(
                                  item.id,
                                  'cantidad',
                                  e.target.value,
                                )
                              }
                              onBlur={() => void guardarCambioEnServidor(item)}
                              className="w-16 px-2 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E8E2D9] text-xs font-semibold text-[#2F2E2C] text-center focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
                            />
                            <span className="text-[11px]">
                              {item.producto.unidad.toLowerCase()}
                            </span>
                          </label>

                          <label className="flex items-center gap-1 text-xs text-[#6E6A63]">
                            <span>$</span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={ed.precio}
                              onChange={(e) =>
                                actualizarEdicion(
                                  item.id,
                                  'precio',
                                  e.target.value,
                                )
                              }
                              onBlur={() => void guardarCambioEnServidor(item)}
                              className="w-20 px-2 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#E8E2D9] text-xs font-semibold text-[#2F2E2C] text-right focus:outline-none focus:border-[#5C7C5E] focus:bg-white"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => void handleEliminar(item.id)}
                            aria-label={`Quitar ${item.producto.nombre}`}
                            className="p-2 rounded-lg text-[#6E6A63] hover:text-[#D97757] hover:bg-[#FDF2EE] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
