import {
  AlertCircle,
  Minus,
  PawPrint,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import NuevoProductoModal from '../components/NuevoProductoModal';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CategoriaProducto,
  CrearProductoPayload,
  EstadoRapido,
  Producto,
} from '../types/api';

const TAB_CONFIG: Array<{
  id: CategoriaProducto;
  label: string;
  icon: typeof UtensilsCrossed;
}> = [
  { id: 'ALIMENTOS', label: 'Alimentos', icon: UtensilsCrossed },
  { id: 'ASEO_LIMPIEZA', label: 'Aseo y Limpieza', icon: Sparkles },
  { id: 'MASCOTAS', label: 'Mascotas', icon: PawPrint },
];

const ESTADOS_RAPIDOS: Array<{ value: EstadoRapido; label: string }> = [
  { value: 'LLENO', label: 'Lleno' },
  { value: 'MEDIO', label: 'Medio' },
  { value: 'BAJO', label: 'Bajo' },
];

function formatearCantidad(valor: number): string {
  return Number.isInteger(valor)
    ? String(valor)
    : valor.toLocaleString('es-VE', { maximumFractionDigits: 2 });
}

export default function DespensaPage() {
  const { hogar } = useHogar();
  const [tabActiva, setTabActiva] = useState<CategoriaProducto>('ALIMENTOS');
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [avisoLista, setAvisoLista] = useState<string | null>(null);

  const tabsVisibles = useMemo(() => {
    return TAB_CONFIG.filter((tab) => {
      if (tab.id === 'ALIMENTOS') return true;
      if (tab.id === 'ASEO_LIMPIEZA') return hogar?.activarAseo ?? true;
      if (tab.id === 'MASCOTAS') return hogar?.activarMascotas ?? false;
      return false;
    });
  }, [hogar?.activarAseo, hogar?.activarMascotas]);

  // Si el usuario desactiva la pestaña actual desde Configuración, vuelve a Alimentos
  useEffect(() => {
    if (!tabsVisibles.some((t) => t.id === tabActiva)) {
      setTabActiva('ALIMENTOS');
    }
  }, [tabsVisibles, tabActiva]);

  const cargarProductos = useCallback(async (categoria: CategoriaProducto) => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getProductos(categoria);
      setProductos(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo cargar el inventario.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarProductos(tabActiva);
  }, [tabActiva, cargarProductos]);

  function mostrarAvisoLista(nombreProducto: string) {
    setAvisoLista(
      `"${nombreProducto}" bajó del mínimo y se agregó automáticamente a tu Lista de Compras.`,
    );
    setTimeout(() => {
      setAvisoLista((actual) =>
        actual?.includes(nombreProducto) ? null : actual,
      );
    }, 4000);
  }

  async function handleAjustarCantidad(producto: Producto, delta: number) {
    try {
      setActualizandoId(producto.id);
      const res = await api.ajustarProducto(producto.id, { delta });
      setProductos((prev) =>
        prev.map((p) => (p.id === producto.id ? res.producto : p)),
      );
      if (res.agregadoAListaCompra) {
        mostrarAvisoLista(res.producto.nombre);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo ajustar el producto.',
      );
    } finally {
      setActualizandoId(null);
    }
  }

  async function handleCambiarEstado(
    producto: Producto,
    estadoRapido: EstadoRapido,
  ) {
    try {
      setActualizandoId(producto.id);
      const res = await api.ajustarProducto(producto.id, { estadoRapido });
      setProductos((prev) =>
        prev.map((p) => (p.id === producto.id ? res.producto : p)),
      );
      if (res.agregadoAListaCompra) {
        mostrarAvisoLista(res.producto.nombre);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo actualizar el estado.',
      );
    } finally {
      setActualizandoId(null);
    }
  }

  async function handleCrearProducto(payload: CrearProductoPayload) {
    const res = await api.crearProducto(payload);
    if (res.producto.categoria === tabActiva) {
      setProductos((prev) =>
        [...prev, res.producto].sort((a, b) =>
          a.nombre.localeCompare(b.nombre),
        ),
      );
    } else {
      setTabActiva(res.producto.categoria);
    }
    if (res.agregadoAListaCompra) {
      mostrarAvisoLista(res.producto.nombre);
    }
  }

  const productosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter((p) => p.nombre.toLowerCase().includes(q));
  }, [productos, busqueda]);

  return (
    <div className="space-y-5">
      {/* Cabecera */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1">
            Control de inventario
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
            Tu despensa
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setModalAbierto(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D97757] hover:bg-[#C26344] text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nuevo producto
        </button>
      </header>

      {/* Pestañas dinámicas */}
      <div
        role="tablist"
        aria-label="Categorías de despensa"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {tabsVisibles.map(({ id, label, icon: Icon }) => {
          const activa = tabActiva === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setTabActiva(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap border transition-colors ${
                activa
                  ? 'bg-[#5C7C5E] border-[#5C7C5E] text-white shadow-sm'
                  : 'bg-white border-[#E8E2D9] text-[#6E6A63] hover:text-[#2F2E2C]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Buscador rápido */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#6E6A63] absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar en esta categoría..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-[#E8E2D9] text-sm text-[#2F2E2C] placeholder:text-[#6E6A63]/70 focus:outline-none focus:border-[#5C7C5E] transition-colors"
        />
      </div>

      {/* Aviso automático de Lista de Compras */}
      {avisoLista && (
        <div className="p-3.5 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-xs sm:text-sm text-[#C26344] flex items-center gap-2.5">
          <ShoppingBasket className="w-4 h-4 shrink-0" />
          <span>{avisoLista}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344]">
          {error}
        </div>
      )}

      {/* Listado de productos */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-36 bg-white rounded-2xl border border-[#E8E2D9] animate-pulse"
            />
          ))}
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E8E2D9] p-8 text-center space-y-2">
          <p className="text-sm font-medium text-[#2F2E2C]">
            {busqueda.trim()
              ? `No encontramos "${busqueda}" en esta categoría.`
              : 'Aún no hay productos aquí.'}
          </p>
          <p className="text-xs text-[#6E6A63]">
            Puedes agregar uno nuevo con el botón superior.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {productosFiltrados.map((producto) => {
            const stockBajo =
              producto.cantidadActual < producto.stockMinimo ||
              producto.estadoRapido === 'BAJO';
            const ocupado = actualizandoId === producto.id;
            const esNoComestible = producto.categoria !== 'ALIMENTOS';

            return (
              <article
                key={producto.id}
                className={`bg-white rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                  stockBajo
                    ? 'border-[#D97757]/50 bg-[#FFFDFB]'
                    : 'border-[#E8E2D9]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#2F2E2C] leading-snug">
                      {producto.nombre}
                    </h3>
                    {stockBajo && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDF2EE] text-[#D97757] text-[11px] font-semibold shrink-0">
                        <AlertCircle className="w-3 h-3" />
                        Stock bajo
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#6E6A63]">
                    <span>
                      Mínimo: {formatearCantidad(producto.stockMinimo)}{' '}
                      {producto.unidad.toLowerCase()}
                    </span>
                    {producto.ultimoPrecioUnitario > 0 && (
                      <span>${producto.ultimoPrecioUnitario.toFixed(2)}</span>
                    )}
                  </div>
                </div>

                {/* Controles rápidos - y + */}
                <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#E8E2D9]">
                  <button
                    type="button"
                    disabled={ocupado || producto.cantidadActual <= 0}
                    onClick={() => void handleAjustarCantidad(producto, -1)}
                    aria-label={`Restar 1 a ${producto.nombre}`}
                    className="w-10 h-10 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#FDF2EE] hover:border-[#D97757]/40 hover:text-[#D97757] text-[#2F2E2C] flex items-center justify-center transition-colors disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="text-center">
                    <span className="font-display text-2xl font-semibold text-[#2F2E2C] leading-none">
                      {formatearCantidad(producto.cantidadActual)}
                    </span>
                    <span className="ml-1 text-xs font-medium text-[#6E6A63]">
                      {producto.unidad.toLowerCase()}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => void handleAjustarCantidad(producto, 1)}
                    aria-label={`Sumar 1 a ${producto.nombre}`}
                    className="w-10 h-10 rounded-xl border border-[#E8E2D9] bg-[#FAF7F2] hover:bg-[#EEF3EE] hover:border-[#5C7C5E]/40 hover:text-[#5C7C5E] text-[#2F2E2C] flex items-center justify-center transition-colors disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {/* Botones rápidos de estado para Aseo y Mascotas */}
                {esNoComestible && (
                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    {ESTADOS_RAPIDOS.map(({ value, label }) => {
                      const activo = producto.estadoRapido === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          disabled={ocupado}
                          onClick={() =>
                            void handleCambiarEstado(producto, value)
                          }
                          className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            activo
                              ? value === 'BAJO'
                                ? 'bg-[#D97757] border-[#D97757] text-white'
                                : value === 'MEDIO'
                                  ? 'bg-[#EEF3EE] border-[#5C7C5E] text-[#5C7C5E]'
                                  : 'bg-[#5C7C5E] border-[#5C7C5E] text-white'
                              : 'bg-[#FAF7F2] border-[#E8E2D9] text-[#6E6A63] hover:text-[#2F2E2C]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {modalAbierto && (
        <NuevoProductoModal
          categoriaInicial={tabActiva}
          categoriasDisponibles={tabsVisibles.map((t) => t.id)}
          onClose={() => setModalAbierto(false)}
          onSubmit={handleCrearProducto}
        />
      )}
    </div>
  );
}
