import {
  AlertTriangle,
  ArrowRight,
  Bell,
  ChefHat,
  Flame,
  Lightbulb,
  Package,
  RefreshCw,
  ShoppingBasket,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  CategoriaProducto,
  GastosMesResponse,
  Producto,
  SugerenciaReceta,
} from '../types/api';

function obtenerMomentoDelDia(): {
  saludo: string;
  etiqueta: string;
  emoji: string;
} {
  const hora = new Date().getHours();
  if (hora >= 5 && hora < 11) {
    return {
      saludo: 'Buenos días',
      etiqueta: 'Hora del desayuno',
      emoji: '🌅',
    };
  }
  if (hora >= 11 && hora < 15) {
    return {
      saludo: 'Buen provecho',
      etiqueta: 'Hora del almuerzo',
      emoji: '🍲',
    };
  }
  if (hora >= 15 && hora < 19) {
    return {
      saludo: 'Buenas tardes',
      etiqueta: 'Hora de la merienda',
      emoji: '☕',
    };
  }
  return {
    saludo: 'Buenas noches',
    etiqueta: 'Hora de la cena',
    emoji: '🌙',
  };
}

const ETIQUETA_DIFICULTAD: Record<string, string> = {
  BASICA: 'Básica',
  INTERMEDIA: 'Intermedia',
  ELABORADA: 'Elaborada',
};

const EMOJI_CATEGORIA: Record<CategoriaProducto, string> = {
  ALIMENTOS: '🥩',
  ASEO_LIMPIEZA: '🫧',
  MASCOTAS: '🐶',
};

const TIPS_HOGAR = [
  'Congela porciones de sofrito criollo (tomate, cebolla y ajo) en cubetas: ahorras tiempo toda la semana.',
  'Revisa los productos con etiqueta naranja antes de salir: ya están sumados automáticamente a tu Lista de Compras.',
  'Escala las recetas según quiénes comen hoy en casa para evitar desperdicios y cuidar el presupuesto.',
  'Mantén actualizada la tasa referencial Bs/USD arriba para ver todos tus gastos convertidos al instante.',
];

export default function DashboardPage() {
  const { hogar } = useHogar();
  const [gastos, setGastos] = useState<GastosMesResponse | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [sugerencias, setSugerencias] = useState<SugerenciaReceta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tipIdx, setTipIdx] = useState(0);

  const cargarResumen = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [gastosData, productosData, recetasData] = await Promise.all([
        api.getGastosMes(),
        api.getProductos(),
        api.getSugerenciasRecetas(hogar?.cantidadPersonasBase),
      ]);
      setGastos(gastosData);
      setProductos(productosData);
      setSugerencias(recetasData.sugerencias.slice(0, 3));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No pudimos conectar con el servidor de Resuelve.',
      );
    } finally {
      setLoading(false);
    }
  }, [hogar?.cantidadPersonasBase]);

  useEffect(() => {
    void cargarResumen();
  }, [cargarResumen]);

  const productosVisibles = useMemo(
    () =>
      productos.filter((p) => {
        if (p.categoria === 'ASEO_LIMPIEZA' && hogar && !hogar.activarAseo) {
          return false;
        }
        if (p.categoria === 'MASCOTAS' && hogar && !hogar.activarMascotas) {
          return false;
        }
        return true;
      }),
    [productos, hogar],
  );

  // Alertas prioritarias (incluyendo mascotas aunque la pestaña esté oculta si hay stock crítico, o respetando visibles + mascotas con alerta)
  const alertasStock = useMemo(() => {
    return productos
      .filter((p) => {
        if (p.categoria === 'ASEO_LIMPIEZA' && hogar && !hogar.activarAseo) {
          return false;
        }
        if (p.categoria === 'MASCOTAS' && hogar && !hogar.activarMascotas) {
          return false;
        }
        return p.cantidadActual < p.stockMinimo || p.estadoRapido === 'BAJO';
      })
      .sort((a, b) => {
        // Primero agotados (0), luego mascotas, luego el resto
        if (a.cantidadActual === 0 && b.cantidadActual !== 0) return -1;
        if (b.cantidadActual === 0 && a.cantidadActual !== 0) return 1;
        if (a.categoria === 'MASCOTAS' && b.categoria !== 'MASCOTAS') return -1;
        if (b.categoria === 'MASCOTAS' && a.categoria !== 'MASCOTAS') return 1;
        return a.nombre.localeCompare(b.nombre);
      });
  }, [productos, hogar]);

  const saludDespensa = useMemo(() => {
    if (productosVisibles.length === 0) return 100;
    const alDia = productosVisibles.length - alertasStock.length;
    return Math.max(0, Math.round((alDia / productosVisibles.length) * 100));
  }, [productosVisibles.length, alertasStock.length]);

  const recetaDestacada = sugerencias[0] ?? null;
  const momento = obtenerMomentoDelDia();
  const nombreMes = new Intl.DateTimeFormat('es-VE', {
    month: 'long',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-line text-xs font-medium text-muted mb-2">
            <span>{momento.emoji}</span>
            <span>{momento.etiqueta}</span>
            <span className="text-line-strong">•</span>
            <span className="text-sage font-semibold">
              {hogar?.cantidadPersonasBase ?? 1}{' '}
              {(hogar?.cantidadPersonasBase ?? 1) === 1 ? 'persona' : 'personas'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-semibold text-ink tracking-tight">
            {momento.saludo},{' '}
            <span className="italic text-sage">
              {hogar?.nombre ?? 'familia'}
            </span>
          </h1>
        </div>

        <button
          type="button"
          onClick={() => void cargarResumen()}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface border border-line text-xs font-semibold text-muted hover:text-ink transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Sincronizar
        </button>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-terra-soft border border-terra/30 text-sm text-terra-dark flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void cargarResumen()}
            className="text-xs font-semibold underline self-start sm:self-auto"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* BENTO GRID PRINCIPAL */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Bloque 1 (Hero 8 cols): Receta sugerida del momento */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="md:col-span-7 lg:col-span-8 aurora-card rounded-3xl border border-line p-6 flex flex-col justify-between gap-5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface/80 border border-line text-xs font-semibold text-sage">
              <Sparkles className="w-3.5 h-3.5" />
              Sugerencia inteligente sin IA · 100% tu despensa
            </span>
            <Link
              to="/recetas"
              className="text-xs font-semibold text-ink hover:text-sage inline-flex items-center gap-1"
            >
              Abrir recetario
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 py-2">
              <div className="h-7 w-2/3 bg-cream/70 rounded-xl animate-pulse" />
              <div className="h-4 w-full bg-cream/70 rounded-lg animate-pulse" />
            </div>
          ) : recetaDestacada ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                    recetaDestacada.estado === 'LISTA_PARA_COCINAR'
                      ? 'bg-sage text-white'
                      : 'bg-terra text-white'
                  }`}
                >
                  {recetaDestacada.estado === 'LISTA_PARA_COCINAR'
                    ? 'Lista para cocinar ahora'
                    : `Te falta${recetaDestacada.ingredientesFaltantesCount === 1 ? '' : 'n'} ${recetaDestacada.ingredientesFaltantesCount}`}
                </span>
                <span className="text-xs text-muted font-medium">
                  {ETIQUETA_DIFICULTAD[recetaDestacada.receta.dificultad]} ·{' '}
                  {recetaDestacada.personasSolicitadas}{' '}
                  {recetaDestacada.personasSolicitadas === 1
                    ? 'porción'
                    : 'porciones'}
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-semibold text-ink leading-tight">
                {recetaDestacada.receta.nombre}
              </h2>
              <p className="text-sm text-muted max-w-xl">
                {recetaDestacada.receta.descripcion}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted py-4">
              Agrega recetas en tu libreta para recibir sugerencias automáticas.
            </p>
          )}

          {recetaDestacada && (
            <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 max-w-xs">
                <div className="h-2 flex-1 rounded-full bg-cream/80 overflow-hidden border border-line">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      recetaDestacada.estado === 'LISTA_PARA_COCINAR'
                        ? 'bg-sage'
                        : 'bg-terra'
                    }`}
                    style={{
                      width: `${recetaDestacada.porcentajeDisponibilidad}%`,
                    }}
                  />
                </div>
                <span className="font-tech text-xs font-bold text-ink">
                  {recetaDestacada.porcentajeDisponibilidad}%
                </span>
              </div>

              <Link
                to="/recetas"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-ink text-cream text-xs font-semibold hover:opacity-90 transition-opacity"
              >
                <ChefHat className="w-4 h-4" />
                Ver pasos y cocinar
              </Link>
            </div>
          )}
        </motion.div>

        {/* Bloque 2 (4 cols): Radar de Alertas (Alimentos, Aseo, Mascotas) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="md:col-span-5 lg:col-span-4 bg-surface rounded-3xl border border-line p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  alertasStock.length > 0
                    ? 'bg-terra-soft text-terra'
                    : 'bg-sage-soft text-sage'
                }`}
              >
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-ink leading-none">
                  Radar del hogar
                </h2>
                <span className="text-[11px] text-muted">
                  Avisos de despensa y mascotas
                </span>
              </div>
            </div>
            <span
              className={`font-tech text-xs font-bold px-2.5 py-1 rounded-full ${
                alertasStock.length > 0
                  ? 'bg-terra-soft text-terra'
                  : 'bg-sage-soft text-sage'
              }`}
            >
              {alertasStock.length}
            </span>
          </div>

          {loading ? (
            <div className="space-y-2">
              <div className="h-10 bg-cream rounded-xl animate-pulse" />
              <div className="h-10 bg-cream rounded-xl animate-pulse" />
            </div>
          ) : alertasStock.length === 0 ? (
            <div className="py-4 px-3 rounded-2xl bg-sage-soft/60 border border-sage/20 text-center space-y-1">
              <p className="text-sm font-semibold text-sage">
                ¡Todo abastecido! ✨
              </p>
              <p className="text-xs text-muted">
                Ningún producto está por debajo del mínimo.
              </p>
            </div>
          ) : (
            <ul className="space-y-2">
              {alertasStock.slice(0, 3).map((prod) => {
                const agotado = prod.cantidadActual <= 0;
                return (
                  <li
                    key={prod.id}
                    className="px-3 py-2.5 rounded-2xl bg-cream/70 border border-line flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg shrink-0" aria-hidden="true">
                        {EMOJI_CATEGORIA[prod.categoria]}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-ink truncate">
                          {prod.nombre}
                        </p>
                        <p className="text-[11px] text-terra-dark">
                          {agotado
                            ? '¡Se acabó!'
                            : prod.estadoRapido === 'BAJO'
                              ? 'Nivel bajo'
                              : `Queda ${prod.cantidadActual} ${prod.unidad.toLowerCase()}`}
                        </p>
                      </div>
                    </div>
                    <AlertTriangle className="w-4 h-4 text-terra shrink-0" />
                  </li>
                );
              })}
            </ul>
          )}

          <div className="pt-2 border-t border-line flex items-center justify-between text-xs">
            <Link
              to="/despensa"
              className="font-semibold text-muted hover:text-ink"
            >
              Ir a Despensa
            </Link>
            <Link
              to="/compras"
              className="font-semibold text-terra inline-flex items-center gap-1 hover:underline"
            >
              <ShoppingBasket className="w-3.5 h-3.5" />
              Ver lista de compras
            </Link>
          </div>
        </motion.div>

        {/* Bloque 3 (4 cols): Gasto del mes */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.12 }}
          className="md:col-span-4 bg-surface rounded-3xl border border-line p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-sage-soft text-sage flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-muted capitalize bg-cream px-2.5 py-1 rounded-full border border-line">
              {nombreMes}
            </span>
          </div>

          <div>
            <p className="text-xs font-medium text-muted">Gasto del mes</p>
            {loading ? (
              <div className="h-9 w-32 bg-cream rounded-lg animate-pulse mt-1" />
            ) : (
              <>
                <p className="font-tech text-3xl font-bold text-ink mt-0.5">
                  ${(gastos?.totalMes ?? 0).toFixed(2)}{' '}
                  <span className="text-xs font-sans font-medium text-muted">
                    {gastos?.monedaPrincipal ?? 'USD'}
                  </span>
                </p>
                {hogar && hogar.tasaCambioReferencia > 1 && (
                  <p className="font-tech text-xs text-muted mt-1">
                    ≈ Bs{' '}
                    {(gastos?.totalMesMonedaLocal ?? 0).toLocaleString(
                      'es-VE',
                      {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      },
                    )}
                  </p>
                )}
              </>
            )}
          </div>

          <Link
            to="/gastos"
            className="pt-3 border-t border-line flex items-center justify-between text-xs font-semibold text-sage hover:underline"
          >
            <span>
              {gastos?.cantidadRegistros ?? 0}{' '}
              {(gastos?.cantidadRegistros ?? 0) === 1
                ? 'compra este mes'
                : 'compras este mes'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        {/* Bloque 4 (4 cols): Nivel de abastecimiento */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.16 }}
          className="md:col-span-4 bg-surface rounded-3xl border border-line p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-cocoa-soft text-cocoa flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
            <span className="font-tech text-xs font-semibold text-muted">
              {productosVisibles.length} productos
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <p className="text-xs font-medium text-muted">
                Salud de tu despensa
              </p>
              <span className="font-tech text-2xl font-bold text-ink">
                {saludDespensa}%
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-cream overflow-hidden border border-line">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  saludDespensa >= 75 ? 'bg-sage' : 'bg-terra'
                }`}
                style={{ width: `${saludDespensa}%` }}
              />
            </div>
          </div>

          <div className="pt-3 border-t border-line flex items-center justify-between text-xs text-muted">
            <span>🥩 Alimentos</span>
            {hogar?.activarAseo && <span>🫧 Aseo</span>}
            {hogar?.activarMascotas && <span>🐶 Mascotas</span>}
          </div>
        </motion.div>

        {/* Bloque 5 (4 cols): Tip del hogar interactivo */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.2 }}
          className="md:col-span-4 bg-surface rounded-3xl border border-line p-5 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-terra">
              <Flame className="w-4 h-4" />
              Dato para ahorrar
            </span>
            <button
              type="button"
              onClick={() => setTipIdx((i) => (i + 1) % TIPS_HOGAR.length)}
              className="text-[11px] font-semibold text-muted hover:text-ink"
            >
              Siguiente →
            </button>
          </div>

          <p className="text-xs sm:text-sm text-ink leading-relaxed">
            “{TIPS_HOGAR[tipIdx]}”
          </p>

          <div className="pt-3 border-t border-line flex items-center gap-1.5 text-[11px] text-muted">
            <Lightbulb className="w-3.5 h-3.5 text-sage shrink-0" />
            <span>Tip #{tipIdx + 1} de tu libreta</span>
          </div>
        </motion.div>
      </section>

      {/* Otras recetas para hoy */}
      {sugerencias.length > 1 && (
        <section className="space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-sage" />
              <h2 className="text-xl font-semibold text-ink">
                Más opciones con tu despensa
              </h2>
            </div>
            <Link
              to="/recetas"
              className="text-xs font-semibold text-sage hover:underline inline-flex items-center gap-1"
            >
              Ver todas
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sugerencias.slice(1, 3).map((sug) => {
              const lista = sug.estado === 'LISTA_PARA_COCINAR';
              const casi = sug.estado === 'CASI_LISTA';

              return (
                <Link
                  key={sug.receta.id}
                  to="/recetas"
                  className="bg-surface rounded-2xl border border-line hover:border-sage/50 p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          lista
                            ? 'bg-sage-soft text-sage'
                            : casi
                              ? 'bg-terra-soft text-terra'
                              : 'bg-cream text-muted border border-line'
                        }`}
                      >
                        {lista
                          ? 'Lista para cocinar'
                          : `Falta${sug.ingredientesFaltantesCount === 1 ? '' : 'n'} ${sug.ingredientesFaltantesCount}`}
                      </span>

                      <span className="text-xs text-muted inline-flex items-center gap-1 font-tech">
                        <Users className="w-3.5 h-3.5" />
                        {sug.personasSolicitadas} porc.
                      </span>
                    </div>

                    <h3 className="text-lg font-semibold text-ink">
                      {sug.receta.nombre}
                    </h3>
                    <p className="text-xs text-muted line-clamp-2">
                      {sug.receta.descripcion}
                    </p>
                  </div>

                  {sug.ingredientesFaltantes.length > 0 && (
                    <p className="text-[11px] text-terra-dark pt-2 border-t border-line">
                      Te falta:{' '}
                      {sug.ingredientesFaltantes
                        .map(
                          (f) =>
                            `${f.nombreProducto ?? f.nombreIngrediente} (${f.cantidadFaltante} ${f.unidad.toLowerCase()})`,
                        )
                        .join(', ')}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
