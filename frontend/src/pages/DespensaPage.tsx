import {
  Minus,
  PawPrint,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { EVENTO_DESPENSA_ACTUALIZADA } from '../components/AgenteDrawer';
import NuevoProductoModal from '../components/NuevoProductoModal';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CategoriaProducto,
  CrearProductoPayload,
  EstadoRapido,
  Producto,
  UnidadMedida,
} from '../types/api';

const TAB_CONFIG: Array<{
  id: CategoriaProducto;
  label: string;
  emoji: string;
  icon: typeof UtensilsCrossed;
}> = [
  { id: 'ALIMENTOS', label: 'Comida', emoji: '🥩', icon: UtensilsCrossed },
  {
    id: 'ASEO_LIMPIEZA',
    label: 'Aseo y casa',
    emoji: '🫧',
    icon: Sparkles,
  },
  { id: 'MASCOTAS', label: 'Mascotas', emoji: '🐶', icon: PawPrint },
];

const ESTADOS_RAPIDOS: Array<{ value: EstadoRapido; label: string }> = [
  { value: 'LLENO', label: 'Lleno' },
  { value: 'MEDIO', label: 'A medias' },
  { value: 'BAJO', label: 'Queda poco' },
];

/**
 * Muestra cantidades de forma cotidiana y cálida (sin decimales técnicos).
 */
function formatearNumeroHumano(valor: number): string {
  if (valor <= 0) return '0';
  const entero = Math.floor(valor);
  const resto = Math.round((valor - entero) * 100) / 100;

  let fraccion = '';
  if (Math.abs(resto - 0.25) <= 0.04) fraccion = '¼';
  else if (Math.abs(resto - 0.5) <= 0.05) fraccion = '½';
  else if (Math.abs(resto - 0.75) <= 0.04) fraccion = '¾';

  if (fraccion) {
    return entero > 0 ? `${entero} ${fraccion}` : fraccion;
  }

  if (Number.isInteger(valor)) return String(valor);
  return valor.toLocaleString('es-VE', { maximumFractionDigits: 1 });
}

function etiquetaUnidadHumana(unidad: UnidadMedida, cantidad: number): string {
  const singular = cantidad === 1;
  switch (unidad) {
    case 'UNIDAD':
      return singular ? 'unidad' : 'unidades';
    case 'PAQUETE':
      return singular ? 'paquete' : 'paquetes';
    case 'KG':
      return 'kg';
    case 'G':
      return 'g';
    case 'L':
      return singular ? 'litro' : 'litros';
    case 'ML':
      return 'ml';
  }
}

type EstadoHumano = {
  etiqueta: 'Suficiente' | 'Queda poco' | 'Agotado';
  clasesBadge: string;
  clasesBorde: string;
};

function obtenerEstadoHumano(producto: Producto): EstadoHumano {
  if (producto.cantidadActual <= 0) {
    return {
      etiqueta: 'Agotado',
      clasesBadge: 'bg-terra-soft text-terra-dark',
      clasesBorde: 'border-terra/50',
    };
  }
  if (
    producto.cantidadActual < producto.stockMinimo ||
    producto.estadoRapido === 'BAJO'
  ) {
    return {
      etiqueta: 'Queda poco',
      clasesBadge: 'bg-cocoa-soft text-cocoa',
      clasesBorde: 'border-cocoa/40',
    };
  }
  return {
    etiqueta: 'Suficiente',
    clasesBadge: 'bg-sage-soft text-sage',
    clasesBorde: 'border-line',
  };
}

export default function DespensaPage() {
  const { hogar, miembroActivo } = useHogar();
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
          : 'No pudimos abrir tu despensa en este momento.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargarProductos(tabActiva);
    const refrescar = () => void cargarProductos(tabActiva);
    window.addEventListener(EVENTO_DESPENSA_ACTUALIZADA, refrescar);
    return () =>
      window.removeEventListener(EVENTO_DESPENSA_ACTUALIZADA, refrescar);
  }, [tabActiva, cargarProductos]);

  function mostrarAvisoLista(nombreProducto: string) {
    setAvisoLista(
      `Anotamos "${nombreProducto}" en tu lista de compras para que no se olvide.`,
    );
    setTimeout(() => {
      setAvisoLista((actual) =>
        actual?.includes(nombreProducto) ? null : actual,
      );
    }, 4000);
  }

  function calcularPasoAjuste(producto: Producto): number {
    if (producto.unidad === 'G' || producto.unidad === 'ML') return 100;
    if (
      (producto.unidad === 'KG' || producto.unidad === 'L') &&
      producto.stockMinimo < 1
    ) {
      return 0.5;
    }
    return 1;
  }

  async function handleAjustarCantidad(producto: Producto, direccion: -1 | 1) {
    const paso = calcularPasoAjuste(producto) * direccion;
    try {
      setActualizandoId(producto.id);
      const res = await api.ajustarProducto(producto.id, {
        delta: paso,
        reportadoPorId: miembroActivo?.id ?? null,
      });
      setProductos((prev) =>
        prev.map((p) => (p.id === producto.id ? res.producto : p)),
      );
      if (res.agregadoAListaCompra) {
        mostrarAvisoLista(res.producto.nombre);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo actualizar la cantidad.',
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
      const res = await api.ajustarProducto(producto.id, {
        estadoRapido,
        reportadoPorId: miembroActivo?.id ?? null,
      });
      setProductos((prev) =>
        prev.map((p) => (p.id === producto.id ? res.producto : p)),
      );
      if (res.agregadoAListaCompra) {
        mostrarAvisoLista(res.producto.nombre);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No se pudo actualizar el nivel.',
      );
    } finally {
      setActualizandoId(null);
    }
  }

  async function handleCrearProducto(payload: CrearProductoPayload) {
    const res = await api.crearProducto({
      ...payload,
      reportadoPorId: miembroActivo?.id ?? null,
    });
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

  const emojiCategoriaActiva =
    TAB_CONFIG.find((t) => t.id === tabActiva)?.emoji ?? '🧺';

  return (
    <div className="space-y-5">
      {/* Cabecera cercana */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-ink">
            Lo que hay en casa
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Ajusta con un toque a medida que uses o compres cosas
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => setModalAbierto(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-terra hover:bg-terra-dark text-white text-sm font-semibold shadow-xs transition-colors"
        >
          <Plus className="w-4 h-4" />
          Agregar producto
        </motion.button>
      </header>

      {/* Pestañas dinámicas */}
      <div
        role="tablist"
        aria-label="Secciones de la despensa"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {tabsVisibles.map(({ id, label, emoji }) => {
          const activa = tabActiva === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activa}
              onClick={() => setTabActiva(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap border transition-all ${
                activa
                  ? 'bg-sage border-sage text-white shadow-xs'
                  : 'bg-surface border-line text-muted hover:text-ink'
              }`}
            >
              <span aria-hidden="true">{emoji}</span>
              {label}
            </button>
          );
        })}
      </div>

      {/* Buscador limpio */}
      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar arroz, huevos, jabón..."
          className="w-full pl-11 pr-4 py-3 rounded-2xl bg-surface border border-line text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:border-sage transition-colors"
        />
      </div>

      {/* Aviso amigable cuando algo pasa a Compras */}
      {avisoLista && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-3.5 rounded-2xl bg-sage-soft border border-sage/30 text-xs sm:text-sm text-sage-dark flex items-center gap-2.5"
        >
          <ShoppingBasket className="w-4 h-4 shrink-0" />
          <span>{avisoLista}</span>
        </motion.div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark">
          {error}
        </div>
      )}

      {/* Tarjetas humanas de despensa */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-40 bg-surface rounded-3xl border border-line animate-pulse"
            />
          ))}
        </div>
      ) : productosFiltrados.length === 0 ? (
        <div className="bg-surface rounded-3xl border border-line p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">
            {busqueda.trim()
              ? `No vimos "${busqueda}" por aquí.`
              : 'Todavía no has anotado productos en esta sección.'}
          </p>
          <p className="text-xs text-muted">
            Toca “Agregar producto” arriba para sumarlo a tu despensa.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {productosFiltrados.map((producto) => {
            const estado = obtenerEstadoHumano(producto);
            const ocupado = actualizandoId === producto.id;
            const esNoComestible = producto.categoria !== 'ALIMENTOS';

            return (
              <motion.article
                layout
                key={producto.id}
                className={`bg-surface rounded-3xl border ${estado.clasesBorde} p-5 flex flex-col justify-between gap-4 transition-colors`}
              >
                {/* Nombre + Foto/Ícono + Badge humano */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {producto.imagenUrl ? (
                      <img
                        src={producto.imagenUrl}
                        alt={producto.nombre}
                        loading="lazy"
                        className="w-11 h-11 rounded-2xl object-cover border border-line shrink-0"
                      />
                    ) : (
                      <span
                        className="w-10 h-10 rounded-2xl bg-cream border border-line flex items-center justify-center text-lg shrink-0"
                        aria-hidden="true"
                      >
                        {emojiCategoriaActiva}
                      </span>
                    )}
                    <h3 className="text-base font-semibold text-ink leading-snug truncate">
                      {producto.nombre}
                    </h3>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${estado.clasesBadge}`}
                  >
                    {estado.etiqueta}
                  </span>
                </div>

                {/* Controles rápidos - y + sin abrir modales */}
                <div className="flex items-center justify-between gap-3 bg-cream/70 rounded-2xl p-2 border border-line/70">
                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    type="button"
                    disabled={ocupado || producto.cantidadActual <= 0}
                    onClick={() => void handleAjustarCantidad(producto, -1)}
                    aria-label={`Restar a ${producto.nombre}`}
                    className="w-11 h-11 rounded-xl bg-surface border border-line hover:border-terra/50 hover:text-terra text-ink flex items-center justify-center transition-colors disabled:opacity-35 shadow-2xs"
                  >
                    <Minus className="w-4 h-4" />
                  </motion.button>

                  <motion.div
                    key={producto.cantidadActual}
                    initial={{ scale: 0.94, opacity: 0.75 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                    className="text-center px-2"
                  >
                    <span className="font-display text-2xl font-semibold text-ink leading-none">
                      {formatearNumeroHumano(producto.cantidadActual)}
                    </span>
                    <span className="block text-xs text-muted mt-0.5">
                      {etiquetaUnidadHumana(
                        producto.unidad,
                        producto.cantidadActual,
                      )}
                    </span>
                  </motion.div>

                  <motion.button
                    whileTap={{ scale: 0.88 }}
                    type="button"
                    disabled={ocupado}
                    onClick={() => void handleAjustarCantidad(producto, 1)}
                    aria-label={`Sumar a ${producto.nombre}`}
                    className="w-11 h-11 rounded-xl bg-surface border border-line hover:border-sage/50 hover:text-sage text-ink flex items-center justify-center transition-colors disabled:opacity-35 shadow-2xs"
                  >
                    <Plus className="w-4 h-4" />
                  </motion.button>
                </div>

                {/* Niveles rápidos cotidianos para Aseo y Mascotas */}
                {esNoComestible && (
                  <div className="grid grid-cols-3 gap-1.5">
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
                          className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                            activo
                              ? value === 'BAJO'
                                ? 'bg-terra border-terra text-white'
                                : value === 'MEDIO'
                                  ? 'bg-cocoa-soft border-cocoa/40 text-cocoa'
                                  : 'bg-sage border-sage text-white'
                              : 'bg-cream border-line text-muted hover:text-ink'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </motion.article>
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
