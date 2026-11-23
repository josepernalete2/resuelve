import {
  AlertTriangle,
  ArrowRight,
  ChefHat,
  Package,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useHogar } from '../context/HogarContext';
import { api } from '../services/api';
import type {
  GastosMesResponse,
  Producto,
  SugerenciaReceta,
} from '../types/api';

function obtenerSaludo(): string {
  const hora = new Date().getHours();
  if (hora < 12) return 'Buenos días';
  if (hora < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

const ETIQUETA_DIFICULTAD: Record<string, string> = {
  BASICA: 'Básica',
  INTERMEDIA: 'Intermedia',
  ELABORADA: 'Elaborada',
};

export default function DashboardPage() {
  const { hogar } = useHogar();
  const [gastos, setGastos] = useState<GastosMesResponse | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [sugerencias, setSugerencias] = useState<SugerenciaReceta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      setSugerencias(recetasData.sugerencias.slice(0, 2));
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

  const productosVisibles = productos.filter((p) => {
    if (p.categoria === 'ASEO_LIMPIEZA' && hogar && !hogar.activarAseo) {
      return false;
    }
    if (p.categoria === 'MASCOTAS' && hogar && !hogar.activarMascotas) {
      return false;
    }
    return true;
  });

  const productosStockBajo = productosVisibles.filter(
    (p) => p.cantidadActual < p.stockMinimo || p.estadoRapido === 'BAJO',
  );

  const nombreMes = new Intl.DateTimeFormat('es-VE', {
    month: 'long',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Saludo cálido */}
      <section className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C7C5E] mb-1">
            {hogar?.nombre ?? 'Tu hogar'} ·{' '}
            {hogar?.cantidadPersonasBase ?? 1}{' '}
            {(hogar?.cantidadPersonasBase ?? 1) === 1 ? 'persona' : 'personas'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#2F2E2C]">
            {obtenerSaludo()}, ¿qué resolvemos hoy?
          </h1>
          <p className="text-sm text-[#6E6A63] mt-1">
            Aquí tienes un vistazo rápido de tu despensa, tus gastos y qué
            puedes cocinar con lo que ya hay en casa.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void cargarResumen()}
          disabled={loading}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E8E2D9] text-xs font-medium text-[#6E6A63] hover:text-[#2F2E2C] transition-colors disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </section>

      {error && (
        <div className="p-4 rounded-2xl bg-[#FDF2EE] border border-[#D97757]/30 text-sm text-[#C26344] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

      {/* Tarjetas de resumen principal */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Gasto del mes actual */}
        <Link
          to="/gastos"
          className="group bg-white rounded-2xl border border-[#E8E2D9] p-5 hover:border-[#5C7C5E]/50 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EEF3EE] text-[#5C7C5E] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-xs font-medium text-[#6E6A63] capitalize bg-[#FAF7F2] px-2.5 py-1 rounded-full border border-[#E8E2D9]">
              {nombreMes}
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-[#6E6A63]">
              Gasto del mes actual
            </p>
            {loading ? (
              <div className="h-9 w-32 bg-[#FAF7F2] rounded-lg animate-pulse mt-1" />
            ) : (
              <>
                <p className="font-display text-3xl font-semibold text-[#2F2E2C] mt-0.5">
                  ${(gastos?.totalMes ?? 0).toFixed(2)}{' '}
                  <span className="text-sm font-sans font-medium text-[#6E6A63]">
                    {gastos?.monedaPrincipal ?? 'USD'}
                  </span>
                </p>
                {hogar && hogar.tasaCambioReferencia > 1 && (
                  <p className="text-xs text-[#6E6A63] mt-1">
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

          <div className="mt-4 pt-3 border-t border-[#E8E2D9] flex items-center justify-between text-xs font-medium text-[#5C7C5E]">
            <span>
              {gastos?.cantidadRegistros ?? 0}{' '}
              {(gastos?.cantidadRegistros ?? 0) === 1
                ? 'compra registrada'
                : 'compras registradas'}
            </span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        {/* Productos con stock bajo */}
        <Link
          to="/despensa"
          className="group bg-white rounded-2xl border border-[#E8E2D9] p-5 hover:border-[#D97757]/50 transition-colors flex flex-col justify-between"
        >
          <div className="flex items-start justify-between gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                productosStockBajo.length > 0
                  ? 'bg-[#FDF2EE] text-[#D97757]'
                  : 'bg-[#EEF3EE] text-[#5C7C5E]'
              }`}
            >
              {productosStockBajo.length > 0 ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <Package className="w-5 h-5" />
              )}
            </div>
            <span className="text-xs font-medium text-[#6E6A63] bg-[#FAF7F2] px-2.5 py-1 rounded-full border border-[#E8E2D9]">
              {productosVisibles.length} en despensa
            </span>
          </div>

          <div className="mt-4">
            <p className="text-xs font-medium text-[#6E6A63]">
              Productos con stock bajo
            </p>
            {loading ? (
              <div className="h-9 w-24 bg-[#FAF7F2] rounded-lg animate-pulse mt-1" />
            ) : (
              <>
                <p className="font-display text-3xl font-semibold text-[#2F2E2C] mt-0.5">
                  {productosStockBajo.length}
                </p>
                <p className="text-xs text-[#6E6A63] mt-1 truncate">
                  {productosStockBajo.length > 0
                    ? productosStockBajo
                        .slice(0, 3)
                        .map((p) => p.nombre)
                        .join(', ')
                    : '¡Todo al día! Nada por debajo del mínimo.'}
                </p>
              </>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#E8E2D9] flex items-center justify-between text-xs font-medium text-[#D97757]">
            <span>Revisar despensa</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>
      </section>

      {/* 2 sugerencias rápidas de recetas para hoy */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-[#5C7C5E]" />
            <h2 className="text-xl font-semibold text-[#2F2E2C]">
              ¿Qué podemos cocinar hoy?
            </h2>
          </div>
          <Link
            to="/recetas"
            className="text-xs font-semibold text-[#5C7C5E] hover:underline inline-flex items-center gap-1"
          >
            Ver recetario
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-44 bg-white rounded-2xl border border-[#E8E2D9] animate-pulse"
              />
            ))}
          </div>
        ) : sugerencias.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E8E2D9] p-6 text-center text-sm text-[#6E6A63]">
            Aún no hay recetas cargadas para sugerir.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sugerencias.map((sug) => {
              const lista = sug.estado === 'LISTA_PARA_COCINAR';
              const casi = sug.estado === 'CASI_LISTA';

              return (
                <article
                  key={sug.receta.id}
                  className="bg-white rounded-2xl border border-[#E8E2D9] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${
                          lista
                            ? 'bg-[#EEF3EE] text-[#5C7C5E]'
                            : casi
                              ? 'bg-[#FDF2EE] text-[#D97757]'
                              : 'bg-[#FAF7F2] text-[#6E6A63] border border-[#E8E2D9]'
                        }`}
                      >
                        {lista
                          ? 'Lista para cocinar'
                          : casi
                            ? `Casi lista (falta${sug.ingredientesFaltantesCount === 1 ? '' : 'n'} ${sug.ingredientesFaltantesCount})`
                            : `Faltan ${sug.ingredientesFaltantesCount} ingredientes`}
                      </span>

                      <span className="text-xs text-[#6E6A63] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {sug.personasSolicitadas}{' '}
                        {sug.personasSolicitadas === 1
                          ? 'porción'
                          : 'porciones'}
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

                  <div className="space-y-2 pt-3 border-t border-[#E8E2D9]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#6E6A63]">
                        Dificultad:{' '}
                        <strong className="text-[#2F2E2C] font-medium">
                          {ETIQUETA_DIFICULTAD[sug.receta.dificultad] ??
                            sug.receta.dificultad}
                        </strong>
                      </span>
                      <span className="font-semibold text-[#5C7C5E]">
                        {sug.porcentajeDisponibilidad}% disponible
                      </span>
                    </div>

                    <div className="h-1.5 w-full rounded-full bg-[#FAF7F2] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          lista ? 'bg-[#5C7C5E]' : 'bg-[#D97757]'
                        }`}
                        style={{ width: `${sug.porcentajeDisponibilidad}%` }}
                      />
                    </div>

                    {sug.ingredientesFaltantes.length > 0 && (
                      <p className="text-[11px] text-[#C26344]">
                        Te falta:{' '}
                        {sug.ingredientesFaltantes
                          .map(
                            (f) =>
                              `${f.nombreProducto ?? f.nombreIngrediente} (${f.cantidadFaltante} ${f.unidad.toLowerCase()})`,
                          )
                          .join(', ')}
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
